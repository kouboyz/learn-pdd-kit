import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { advance, canFix, initialState, visibleRecords } from "../../review.ts";

const actions = [
  "send", "required", "unspecified", "reconsider", "confirm", "addCase", "pass", "violation", "toggle",
  "fix", "review", "earlyMerge", "ask", "runTests", "compare", "repair", "rerun",
  "read", "merge", "hold", "restart",
];
const cases = Number(process.env.PDD_CASES ?? 100);
assert(Number.isSafeInteger(cases) && cases >= 0);
const seed = process.env.PDD_SEED ?? "review";
let draw = 0;
function pick(options) {
  const hash = createHash("sha256").update(`${seed}:${draw++}`).digest();
  return options[hash.readUInt32BE() % options.length];
}

// Intern observed states. Trace steps carry the input and the resulting state's 1-based index.
const states = new Map();
function visit(state, prefix) {
  const key = JSON.stringify(state, Object.keys(state).sort());
  if (!states.has(key)) {
    const id = states.size + 1;
    states.set(key, { id, state: Object.freeze(state), prefix, moves: [] });
  }
  return states.get(key);
}

function record(state, action, trace) {
  const next = advance(state, action);
  assert.equal(next === state, isDeepStrictEqual(next, state), `no-op identity: ${action}`);
  const { id } = visit(next, trace);
  trace.push([action, id]);
  return next;
}

let changes = 0;
const traces = [];
visit(initialState, []);
// Map iteration also visits newly discovered states, in breadth-first order.
for (const { state, prefix, moves } of states.values()) {
  for (const action of actions) {
    const trace = [...prefix];
    const next = record(state, action, trace);
    traces.push(trace);
    if (next !== state) {
      changes++;
      if (action !== "reconsider") moves.push(action);
    }
  }
}
const edges = traces.length;
console.log(`${states.size} states x ${actions.length} inputs: ${changes} changes, ${edges - changes} no-ops`);

// Bias towards advancing, while retaining invalid inputs, resets and repeated comparisons.
for (let i = 0; i < cases; i++) {
  const trace = [];
  let state = initialState;
  for (let j = 0; j < 32; j++) {
    const { moves } = visit(state, trace);
    const options = moves.length && pick([1, 2, 3, 4]) <= 3 ? moves : actions;
    state = record(state, pick(options), trace);
  }
  traces.push(trace);
}
assert.equal(states.size * actions.length, edges);

const tuple = (values) => `<<${values.join(", ")}>>`;
const fields = ["step", "initialIntent", "scope", "prediction", "mode", "condition", "earlyMerge", "decision"];
function observation({ state }) {
  for (const [key, value] of Object.entries(state)) {
    assert(fields.includes(key) && value !== "-");
    assert.equal(typeof value, key === "earlyMerge" ? "boolean" : "string");
  }
  const record = fields.map((key) => {
    let value = state[key] ?? "-";
    if (typeof value === "boolean") value = value ? "early" : "direct";
    return `${key} |-> ${JSON.stringify(value)}`;
  });
  const visible = tuple(visibleRecords(state).map((s) => JSON.stringify(s)));
  const fix = state.step === "records" && canFix(state);
  assert.equal(typeof fix, "boolean");
  return `[value |-> [${record.join(", ")}], visible |-> ${visible}, canFix |-> ${fix ? "TRUE" : "FALSE"}]`;
}

const data = `---- MODULE Observed ----
Inputs == {${actions.map((a) => JSON.stringify(a)).join(", ")}}
Observations == <<\n${Array.from(states.values(), observation).join(",\n")}\n>>
Traces == <<\n${traces.map((trace) => tuple(trace.map(([a, id]) => tuple([JSON.stringify(a), id])))).join(",\n")}\n>>
====
`;

function replay(dir) {
  for (const file of ["../Review.tla", "Replay.tla"]) {
    copyFileSync(new URL(file, import.meta.url), join(dir, basename(file)));
  }
  writeFileSync(join(dir, "Observed.tla"), data);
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
  const longest = new Array(traces.length).fill(-1);
  for (const block of dump) {
    const id = Number(block.match(/traceId = (\d+)/)[1]) - 1;
    const position = Number(block.match(/position = (\d+)/)[1]);
    longest[id] = Math.max(longest[id], position);
  }
  assert(longest.every((position) => position >= 0), "missing trace in TLC dump");
  return longest;
}

if (process.argv[2] === "--record-only") {
  console.log("Recorded traces only");
} else {
  const dir = mkdtempSync(join(tmpdir(), "review-replay-"));
  const summary = { cases, edge_cases: edges, disagreements: 0, replayed: 0, examples: [] };
  try {
    const longest = replay(dir);
    traces.forEach((trace, index) => {
      const matched = longest[index];
      console.log(`Trace ${index + 1}: ${matched}/${trace.length} steps matched`);
      if (matched !== trace.length) {
        summary.disagreements++;
        if (summary.examples.length < 5) {
          summary.examples.push({ actions: trace.map(([action]) => action), matched });
        }
      }
    });
    summary.replayed = traces.length;
  } catch (error) {
    console.error(error);
    summary.disagreements = traces.length;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(JSON.stringify(summary));
  // A mutant counts as detected only if TLC actually judged the traces.
  if (summary.replayed !== traces.length) process.exitCode = 125;
  else if (summary.disagreements) process.exitCode = 1;
}
