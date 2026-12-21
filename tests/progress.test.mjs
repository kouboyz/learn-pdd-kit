import assert from "node:assert/strict";
import test from "node:test";
import { progressKey, readProgress, updateProgress } from "../src/lib/progress.ts";

const first = ["send", "required", "confirm", "pass"];
const review = [...first, "toggle", "toggle", "fix", "review"];
const complete = [...review, "earlyMerge", "ask", "runTests", "read", "hold"];
const saved = (actions, fields) => JSON.stringify({ version: 2, revision: "a".repeat(32), actions, ...fields });

function storage(raw = null) {
  const store = {
    raw,
    reads: 0,
    writes: 0,
    getItem(key) {
      assert.equal(key, progressKey);
      store.reads++;
      return store.raw;
    },
    setItem(key, value) {
      assert.equal(key, progressKey);
      store.writes++;
      if (store.full) throw new DOMException("Full", "QuotaExceededError");
      store.raw = value;
    },
  };
  const getStorage = () => store;
  return {
    store,
    read: () => readProgress(getStorage),
    act: (progress, action) => updateProgress(progress, action, getStorage),
  };
}

test("invalid data is rejected as a whole and replaced only on a valid action", async () => {
  for (const raw of [
    "", "{", "null", "[]", "{}", saved(first, { version: 3 }), saved(first, { version: "1" }),
    saved(first, { revision: undefined }), saved(first, { revision: "G".repeat(32) }),
    saved(first, { revision: "b".repeat(33) }), saved(first, { step: "reflection" }),
    saved(null), saved("send"), saved([["send"]]), saved(["send", "unknown"]),
    saved(["send", "send"]), saved(["send", "required", "reconsider"]),
    saved([...first, "fix"]), saved([...first, "toggle", "fix"]),
    saved([...first, "toggle", "toggle", "toggle"]), saved(Array(1000).fill("send")),
    saved([...review, "ask", "runTests"], { version: 1 }),
    saved([...review, "ask", "merge"], { version: 1 }),
    saved([...review, "ask", "read"]),
    ...["confirm", "review", "ask", "runTests", "read"].map((skip) => saved(complete.filter((a) => a !== skip))),
  ]) {
    const { read, act, store } = storage(raw);
    const invalid = read();
    assert.equal(invalid.status, "invalid", raw.slice(0, 160));
    assert.deepEqual(invalid.state, { step: "request" });
    assert.deepEqual(invalid.actions, []);
    await act(invalid, "merge");
    assert.equal(store.writes, 0);
    const started = await act(invalid, "send");
    assert.equal(started.status, "ready");
    assert.deepEqual(read().actions, ["send"]);
  }
});

test("version 2 restores the code and simulated results as separate checkpoints", async () => {
  const { read, act, store } = storage(saved(review));
  await act(read(), "ask");
  assert.equal(JSON.parse(store.raw).version, 2);
  const code = read();
  assert.equal(code.state.step, "testCode");
  assert.equal(await act(code, "read"), code);
  await act(code, "runTests");
  assert.equal(read().state.step, "tests");
  assert.deepEqual(read().actions, [...review, "ask", "runTests"]);
});

test("version 1 resumes at the original screen on both routes without rewriting storage", () => {
  for (const route of [[], ["earlyMerge"]]) {
    const asked = [...review, ...route, "ask"];
    for (const [tail, step] of [
      [[], "tests"], [["read"], "decide"], [["read", "merge"], "reflection"], [["read", "hold"], "reflection"],
    ]) {
      const raw = saved([...asked, ...tail], { version: 1 });
      const { read, store } = storage(raw);
      const progress = read();
      assert.equal(progress.status, "ready");
      assert.equal(progress.state.step, step);
      assert.equal(progress.state.earlyMerge, route.length > 0);
      assert.equal(progress.state.decision, tail[1]);
      assert.deepEqual(progress.actions, [...asked, "runTests", ...tail]);
      assert.equal(progress.raw, raw);
      assert.equal(store.writes, 0);
    }
  }
});

test("a legacy attempt upgrades only on the next successful write", async () => {
  const raw = saved([...review, "ask"], { version: 1 });
  const { read, act, store } = storage(raw);
  store.full = true;
  const failed = await act(read(), "read");
  assert.equal(failed.status, "unsaved");
  assert.equal(store.raw, raw);
  store.full = false;
  await act(failed, "hold");
  assert.equal(JSON.parse(store.raw).version, 2);
  assert.deepEqual(read().actions, [...review, "ask", "runTests", "read", "hold"]);
});

test("unreadable storage stays untouched even if access returns during the lesson", async () => {
  function denied() { throw new DOMException("Denied", "SecurityError"); }
  for (const getStorage of [denied, () => ({ getItem: denied })]) {
    const { store, act } = storage(saved(complete));
    let progress = readProgress(getStorage);
    assert.equal(progress.status, "unavailable");
    for (const action of first) progress = await act(progress, action);
    assert.equal(progress.status, "unavailable");
    assert.equal(progress.state.step, "records");
    assert.equal(store.reads, 0);
    assert.equal(store.writes, 0);
  }
});

test("a failed write keeps the last save and the next action retries the whole attempt", async () => {
  const { read, act, store } = storage(saved(first));
  store.full = true;
  const unsaved = await act(read(), "toggle");
  assert.equal(unsaved.status, "unsaved");
  assert.equal(unsaved.state.condition, "unspecified");
  assert.equal(store.raw, saved(first));
  store.full = false;
  let progress = unsaved;
  for (let i = 2; i <= 20; i++) {
    progress = await act(progress, "toggle");
    assert.equal(progress.status, "ready");
    const restored = read();
    assert.deepEqual(restored.actions, [...first, ...Array(i % 2 ? 1 : 2).fill("toggle")]);
    assert.equal(restored.state.mode, "compare");
    assert.equal(restored.state.condition, i % 2 ? "unspecified" : "required");
    assert.equal(restored.state.initialIntent, "required");
  }
});

test("reading a completed attempt and trying to edit it leave its exact bytes untouched", async () => {
  const { read, act, store } = storage(saved(complete));
  const progress = read();
  assert.equal(progress.state.decision, "hold");
  for (const action of ["reconsider", "toggle", "merge"]) {
    assert.deepEqual(await act(progress, action), progress);
  }
  assert.equal(store.writes, 0);
  assert.equal(store.raw, saved(complete));
});

for (const [action, before, after] of [["restart", complete, []], ["reconsider", first, ["send"]]]) {
  test(`${action} keeps the current attempt on failure and replaces it on retry`, async () => {
    const { read, act, store } = storage(saved(before));
    store.full = true;
    const failed = await act(read(), action);
    assert.equal(failed.status, "resetFailed");
    assert.deepEqual(failed.state, read().state);
    assert.deepEqual(failed.actions, before);
    assert.equal(store.raw, saved(before));
    store.full = false;
    const reset = await act(failed, action);
    assert.equal(reset.status, "ready");
    assert.deepEqual(read().state, { step: after.length ? "intent" : "request" });
    assert.deepEqual(read().actions, after);
    assert.match(JSON.parse(store.raw).revision, /^[a-f0-9]{32}$/);
    assert.notEqual(JSON.parse(store.raw).revision, "a".repeat(32));
  });
}

test("a stale tab cannot overwrite a restart even if the new learner repeats the same actions", async () => {
  const { read, act, store } = storage(saved(first));
  const stale = read();
  let current = await act(read(), "restart");
  for (const action of first) current = await act(current, action);
  assert.deepEqual(current.state, stale.state);
  const writes = store.writes;
  for (const action of ["toggle", "restart"]) {
    const rejected = await act(stale, action);
    assert.equal(rejected.status, "conflict");
    assert.deepEqual(rejected.state, stale.state);
    assert.equal(store.writes, writes);
  }
});
