import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { progressKey, readProgress, updateProgress } from "../../progress.ts";

const inputs = [
  "send", "required", "unspecified", "reconsider", "confirm", "addCase", "pass", "violation", "toggle",
  "fix", "compare", "repair", "rerun", "review", "earlyMerge", "ask", "runTests", "read",
  "merge", "hold", "restart",
];
const cases = Number(process.env.PDD_CASES ?? 100);
assert(Number.isSafeInteger(cases) && cases >= 0);
const seed = process.env.PDD_SEED ?? "phase4b";
let draw = 0;
function pick(options) {
  const hash = createHash("sha256").update(seed + ":" + draw++).digest();
  return options[hash.readUInt32BE() % options.length];
}

const trials = [];
const samples = new Map();
const truncated = '{"version":4,';
const snapshot = (actions) => JSON.stringify({ version: 4, revision: "0".repeat(32), actions });
function from(raw) {
  return readProgress(() => ({ getItem: () => raw }));
}

function observe(progress, raw, access) {
  const { state, actions, status } = progress;
  const restored = from(raw);
  assert.equal(restored.status, raw === truncated ? "invalid" : "ready");
  if (access !== "denied" && access !== "stale") assert.equal(progress.raw, raw);
  if (raw === truncated) assert.equal(status, "invalid");
  else assert.ok(["ready", "unsaved", "resetFailed", "unavailable", "conflict"].includes(status));
  const sample = { state, actions, access, stored: restored.actions, restored: restored.state };
  const key = JSON.stringify(sample);
  if (!samples.has(key)) samples.set(key, { ...sample, id: samples.size + 1 });
  return samples.get(key).id;
}

// Each event also probes the decoder with the uncompressed, unfiltered input.
function trial(raw) {
  let current = from(raw);
  let access = "clean";
  const trace = [];
  trials.push(trace);
  return async (input, ok = true) => {
    const before = observe(current, raw, access);
    const accepts = from(snapshot([...current.actions, input])).status === "ready";
    const getStorage = () => ({
      getItem(key) { assert.equal(key, progressKey); return raw; },
      setItem(key, value) {
        assert.equal(key, progressKey);
        if (!ok) throw new Error("quota");
        raw = value;
      },
    });
    let next;
    if (input === "reload") {
      next = readProgress(getStorage);
      access = "clean";
    } else if (input === "denied") {
      next = readProgress(() => { throw new Error("denied"); });
      assert.equal(next.status, "unavailable");
      access = "denied";
    } else if (input === "external") {
      const reset = await updateProgress(from(raw), "restart", getStorage);
      assert.equal(reset.state.step, "request");
      next = current;
      access = "stale";
    } else {
      next = await updateProgress(current, input, getStorage);
      if (next.status !== "resetFailed") {
        access = { ready: "clean", unsaved: "dirty", unavailable: "denied", conflict: "stale" }[next.status];
      }
    }
    trace.pop();
    trace.push([before, input, ok, accepts], [observe(next, raw, access)]);
    current = next;
    return next;
  };
}

// Find all persisted states from the real implementation, including both parities of comparison.
const reachable = new Map([["[]", { actions: [], forward: [] }]]);
for (const { actions, forward } of reachable.values()) {
  for (const input of inputs) {
    const next = await trial(snapshot(actions))(input, true);
    const key = JSON.stringify(next.actions);
    if (!reachable.has(key)) reachable.set(key, { actions: next.actions, forward: [] });
    if (key !== JSON.stringify(actions) && input !== "reconsider") forward.push(input);
    await trial(snapshot(actions))(input, false);
  }
}
assert.equal(reachable.size, 160);
console.log(reachable.size + " restored paths x " + inputs.length + " inputs x 2 write outcomes");
for (const { actions, forward } of reachable.values()) {
  if (!actions.length) continue;
  const step = trial(snapshot(actions));
  await step("denied");
  await step("send");
  await step("reload");
  await step("external");
  assert.equal((await step(forward[0])).status, "conflict");
  await step("reload");
}
// The parser rejects a truncated record. Replay the empty attempt it returns,
// then check that a successful write and reload replace the broken record.
const recover = trial(truncated);
await recover("send");
await recover("reload");
const edges = trials.length;
for (let i = 0; i < cases; i++) {
  let current = pick([...reachable.values()]);
  const step = trial(snapshot(current.actions));
  for (let j = 0; j < 16; j++) {
    const options = pick([0, 1, 2, 3]) ? current.forward : inputs;
    const next = await step(pick(options), pick([true, true, false]));
    current = reachable.get(JSON.stringify(next.actions));
  }
}

const tuple = (values) => "<<" + values.join(", ") + ">>";
const literal = (x) => typeof x === "boolean" ? (x ? "TRUE" : "FALSE") : JSON.stringify(x);
const fields = ["step", "initialIntent", "scope", "prediction", "mode", "condition", "earlyMerge", "decision"];
function screen(state) {
  const record = fields.map((field) => {
    let value = state[field] ?? "-";
    if (typeof value === "boolean") value = value ? "early" : "direct";
    return field + " |-> " + literal(value);
  });
  return "[" + record.join(", ") + "]";
}

function replay(dir) {
  for (const file of ["../Review.tla", "../Progress.tla", "Replay.tla"]) {
    copyFileSync(new URL(file, import.meta.url), join(dir, basename(file)));
  }
  const rows = [...samples.values()];
  const observed = rows.map(({ state, actions, stored, access }) =>
    "[screen |-> " + screen(state) + ", actions |-> " + tuple(actions.map(literal)) +
    ", stored |-> " + tuple(stored.map(literal)) + ", access |-> " + literal(access) + "]");
  writeFileSync(join(dir, "Observed.tla"), [
    "---- MODULE Observed ----",
    "Inputs == {" + inputs.map(literal).join(", ") + "}",
    "Longest == " + Math.max(...rows.map(({ actions }) => actions.length)),
    "Samples == " + tuple(observed),
    "Restored == " + tuple(rows.map(({ restored }) => screen(restored))),
    "Trials == " + tuple(trials.map((trace) => tuple(trace.map((step) => tuple(step.map(literal)))))),
    "====",
  ].join("\n"));
  writeFileSync(join(dir, "Replay.cfg"), "INIT ReplayInit\nNEXT ReplayNext\nINVARIANT InBounds\n");
  const result = spawnSync("pdd-kit", ["tool", "tla", "tlc", "Replay.tla", "-dump", "prefixes"], {
    cwd: dir, encoding: "utf8",
  });
  if (result.error) throw result.error;
  const completed = result.stdout.match(/^PASS: TLC explored all (\d+) distinct reachable states/m);
  if (!completed || result.status !== 0) throw new Error(result.stdout + result.stderr);
  console.log(completed[0]);
  const dump = readFileSync(join(dir, "prefixes.dump"), "utf8").split(/^State \d+:\s*$/m).slice(1);
  assert.equal(dump.length, Number(completed[1]));
  const longest = new Array(trials.length).fill(-1);
  for (const block of dump) {
    const id = Number(block.match(/trial = (\d+)/)[1]) - 1;
    const cursor = Number(block.match(/cursor = (\d+)/)[1]);
    longest[id] = Math.max(longest[id], cursor);
  }
  assert(longest.every((cursor) => cursor >= 0));
  return longest;
}

if (process.argv[2] === "--record-only") {
  console.log("Recorded traces only");
} else {
  const dir = mkdtempSync(join(tmpdir(), "progress-replay-"));
  const summary = { cases, edge_cases: edges, disagreements: 0, replayed: 0, examples: [] };
  try {
    const longest = replay(dir);
    trials.forEach((trace, index) => {
      const matched = longest[index];
      console.log("Trace " + (index + 1) + ": " + matched + "/" + (trace.length - 1) + " steps matched");
      if (matched !== trace.length - 1) {
        summary.disagreements++;
        if (summary.examples.length < 5) summary.examples.push({ trace, matched });
      }
    });
    summary.replayed = trials.length;
  } catch (error) {
    console.error(error);
    summary.disagreements = trials.length;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(JSON.stringify(summary));
  if (summary.replayed !== trials.length) process.exitCode = 125;
  else if (summary.disagreements) process.exitCode = 1;
}
