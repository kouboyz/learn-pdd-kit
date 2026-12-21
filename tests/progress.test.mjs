import assert from "node:assert/strict";
import test from "node:test";
import { progressKey, readProgress, updateProgress } from "../src/lib/progress.ts";

const first = ["send", "required", "confirm", "pass"];
const fixed = [...first, "toggle", "toggle", "fix"];
const review = [...fixed, "compare", "repair", "rerun", "review"];
const complete = [...review, "earlyMerge", "ask", "runTests", "read", "hold"];
const legacyReview = [...fixed, "review"];
const saved = (actions, fields) => JSON.stringify({ version: 4, revision: "a".repeat(32), actions, ...fields });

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
    "", "{", "null", "[]", "{}", saved(first, { version: 5 }), saved(first, { version: "1" }),
    saved(first, { revision: undefined }), saved(first, { revision: "G".repeat(32) }),
    saved(first, { revision: "b".repeat(33) }), saved(first, { step: "reflection" }),
    saved(null), saved("send"), saved([["send"]]), saved(["send", "unknown"]),
    saved(["send", "send"]), saved(["send", "required", "reconsider"]),
    saved(["send", "required", "confirm", "addCase"]),
    saved(["send", "required", "addCase", "confirm"]),
    saved(["send", "required", "addCase", "addCase"]),
    saved([...first, "fix"]), saved([...first, "toggle", "fix"]),
    saved([...first, "toggle", "toggle", "toggle"]), saved(Array(1000).fill("send")),
    saved([...legacyReview, "ask", "runTests"], { version: 1 }),
    saved([...legacyReview, "ask", "merge"], { version: 1 }),
    saved([...review, "ask", "read"]),
    saved([...review, "ask", "runTests", "compare"]),
    saved(legacyReview),
    saved([...legacyReview, "ask", "read"], { version: 2 }),
    saved([...legacyReview, "ask", "runTests", "read"], { version: 3 }),
    saved([...legacyReview, "ask", "runTests", "compare", "rerun"], { version: 3 }),
    ...[1, 2, 3].flatMap((version) => [
      saved([...fixed, "compare"], { version }),
      saved([...legacyReview, "earlyMerge", "earlyMerge"], { version }),
      saved([...legacyReview, "ask", "unknown"], { version }),
      saved([...legacyReview, "ask", 1], { version }),
    ]),
    ...[1, 2].flatMap((version) => {
      const tests = [...legacyReview, "ask", ...(version === 1 ? [] : ["runTests"])];
      return [["compare"], ["read", "rerun"], ["read", "merge", "hold"], ["hold"]]
        .map((tail) => saved([...tests, ...tail], { version }));
    }),
    ...["confirm", "review", "ask", "runTests", "compare", "repair", "rerun", "read"].map((skip) => saved(complete.filter((a) => a !== skip))),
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

for (const [choice, scope] of [["confirm", "basic"], ["addCase", "case"]]) {
  test(`version 4 preserves the ${scope} plan through reloads until reset`, async () => {
    const { read, act, store } = storage();
    const path = complete.with(2, choice);
    for (const [index, action] of path.entries()) {
      await act(read(), action);
      const restored = read();
      assert.equal(restored.status, "ready");
      assert.deepEqual(restored.actions, path.slice(0, index + 1));
      assert.equal(restored.state.scope, index < 2 ? undefined : scope);
    }
    const completed = read();
    assert.equal(completed.state.step, "reflection");
    assert.equal(completed.legacyCompleted, undefined);
    assert.equal(await act(completed, "reconsider"), completed);
    assert.equal(store.writes, path.length);
    await act(completed, "restart");
    assert.deepEqual(read().state, { step: "request" });
    assert.deepEqual(read().actions, []);

    for (const action of path.slice(0, -1)) await act(read(), action);
    await act(read(), "reconsider");
    assert.deepEqual(read().state, { step: "intent" });
    assert.deepEqual(read().actions, ["send"]);
  });
}

test("version 4 resumes the proof and each later checkpoint on both routes", async () => {
  for (const route of [[], ["earlyMerge"]]) {
    const actions = [...fixed];
    const { read, act, store } = storage(saved(actions));
    for (const [action, step] of [
      ["compare", "mismatch"], ["repair", "patch"], ["rerun", "rechecked"], ["review", "review"],
      ...route.map((action) => [action, "gap"]),
      ["ask", "testCode"], ["runTests", "tests"], ["read", "decide"], ["hold", "reflection"],
    ]) {
      const before = read();
      if (action !== "read") assert.equal(await act(before, "read"), before);
      await act(before, action);
      actions.push(action);
      assert.equal(JSON.parse(store.raw).version, 4);
      const progress = read();
      assert.equal(progress.state.step, step);
      assert.deepEqual(progress.actions, actions);
      assert.equal(progress.legacyCompleted, undefined);
      assert.equal(progress.legacyRewound, undefined);
    }
  }
});

for (const [version, checks] of [
  [1, ["ask", "read"]],
  [2, ["ask", "runTests", "read"]],
  [3, ["ask", "runTests", "compare", "repair", "rerun", "read"]],
]) {
  test(`version ${version} keeps each shared checkpoint through the model fix`, () => {
    for (let length = 0; length <= fixed.length; length++) {
      const actions = fixed.slice(0, length);
      const raw = saved(actions, { version });
      const { read, store } = storage(raw);
      const progress = read();
      assert.equal(progress.status, "ready");
      assert.deepEqual(progress.state, storage(saved(actions)).read().state);
      assert.deepEqual(progress.actions, actions);
      assert.equal(progress.legacyRewound, undefined);
      assert.equal(progress.raw, raw);
      assert.equal(store.writes, 0);
    }
  });

  for (const [choice, scope] of [["confirm", "basic"], ["addCase", "case"]]) {
    const plan = fixed.with(2, choice);
    test(`version ${version} resumes an unfinished ${scope} review before the Rust proof`, async () => {
      for (const route of [[], ["earlyMerge"]]) {
        const previous = [...plan, "review", ...route, ...checks];
        for (let length = plan.length + 1; length <= previous.length; length++) {
          const raw = saved(previous.slice(0, length), { version });
          const { read, act, store } = storage(raw);
          const progress = read();
          assert.equal(progress.status, "ready");
          assert.equal(progress.legacyRewound, true);
          assert.equal(progress.legacyCompleted, undefined);
          assert.deepEqual(progress.state, {
            step: "records", initialIntent: "required", scope, prediction: "pass", mode: "fixed", condition: "required",
          });
          assert.deepEqual(progress.actions, plan);
          assert.equal(progress.raw, raw);
          assert.equal(await act(progress, "review"), progress);
          assert.equal(store.writes, 0);
          store.full = true;
          const failed = await act(progress, "compare");
          assert.equal(failed.status, "unsaved");
          assert.equal(failed.legacyRewound, undefined);
          assert.equal(store.raw, raw);
          store.full = false;
          await act(failed, "repair");
          assert.equal(JSON.parse(store.raw).version, 4);
          assert.deepEqual(read().actions, [...plan, "compare", "repair"]);
          assert.equal(read().state.scope, scope);
          assert.equal(read().state.step, "patch");
        }
      }
    });

    test(`version ${version} keeps the original ${scope} decision and history read-only`, async () => {
      for (const route of [[], ["earlyMerge"]]) {
        for (const decision of ["hold", "merge"]) {
          const old = [...plan, "review", ...route, ...checks, decision];
          const raw = saved(old, { version });
          const { read, act, store } = storage(raw);
          const progress = read();
          assert.equal(progress.status, "ready");
          assert.equal(progress.legacyCompleted, true);
          assert.equal(progress.legacyRewound, undefined);
          assert.deepEqual(progress.state, {
            step: "reflection", initialIntent: "required", scope, prediction: "pass", earlyMerge: route.length > 0, decision,
          });
          assert.deepEqual(progress.actions, old);
          for (const action of ["reconsider", "addCase", "confirm", "compare", "merge"]) {
            assert.equal(await act(progress, action), progress);
          }
          assert.equal(store.writes, 0);
          store.full = true;
          const failed = await act(progress, "restart");
          assert.equal(failed.status, "resetFailed");
          assert.equal(failed.legacyCompleted, true);
          assert.equal(store.raw, raw);
          store.full = false;
          const reset = await act(failed, "restart");
          assert.equal(reset.legacyCompleted, undefined);
          assert.deepEqual(read().state, { step: "request" });
          assert.equal(JSON.parse(store.raw).version, 4);
          assert.deepEqual(read().actions, []);
          assert.equal(storage(saved([...old, "hold"], { version })).read().status, "invalid");
        }
      }
    });
  }
}

test("the first proof request replaces the old suffix and invalidates a second reader", async () => {
  const old = [...legacyReview, "earlyMerge", "ask", "runTests", "compare", "repair", "rerun"];
  const { read, act, store } = storage(saved(old, { version: 3 }));
  const stale = read();
  const requested = await act(read(), "compare");
  assert.equal(requested.legacyRewound, undefined);
  assert.equal(requested.state.step, "mismatch");
  assert.equal("earlyMerge" in requested.state, false);
  assert.equal(JSON.parse(store.raw).version, 4);
  assert.deepEqual(read().actions, [...fixed, "compare"]);
  assert.equal((await act(stale, "reconsider")).status, "conflict");
  assert.equal(store.writes, 1);
  assert.deepEqual(read(), requested);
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
