import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const files = new Map(readdirSync(import.meta.dirname)
  .filter((name) => /\.(tla|cfg)$/.test(name))
  .map((name) => [name, readFileSync(new URL(name, import.meta.url), "utf8")]));

// Mutate a single expression in a fresh copy. A parse error or a different
// violation must never count as a successful negative check.
function check(invariant, before, after, module = "MCProgress", file = "Progress.tla") {
  assert.equal(files.get(file).split(before).length, 2, "Expected one occurrence of " + before);
  const dir = mkdtempSync(join(tmpdir(), "progress-negative-"));
  try {
    for (const [name, content] of files) {
      writeFileSync(join(dir, name), name === file ? content.replace(before, after) : content);
    }
    console.log("\n" + file + ": " + before + " -> " + after);
    const { error, status, stdout, stderr } = spawnSync("pdd-kit",
      ["tool", "tla", "tlc", module + ".tla"], { cwd: dir, encoding: "utf8" });
    if (error) throw error;
    const trace = stdout.split("\n\n")[0];
    const verdict = trace.match(/^COUNTEREXAMPLE: invariant (\w+) is violated\b/);
    const steps = trace.match(/^ +\d+\. /gm)?.length ?? 0;
    if (status !== 1 || verdict?.[1] !== invariant || !/^exit 12$/m.test(stdout)
      || steps < 2 || /^(ERROR|UNCHECKED|PASS):/m.test(stdout + stderr)) {
      throw new Error("Expected " + invariant + " (CLI 1, TLC 12). Got " + status + "\n" + stdout + stderr);
    }
    console.log(trace + "\nCLI 1, TLC 12");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Overwrite the initial choice, lose the extra test or forget the comparison.
check("RoundTrip", "THEN Invalid ELSE Apply(s, a)",
  'THEN Invalid ELSE IF a = "toggle" THEN [Apply(s, a) EXCEPT !.initialIntent = s.condition] ELSE Apply(s, a)');
check("RoundTrip", "THEN Invalid ELSE Apply(s, a)",
  'THEN Invalid ELSE IF a = "addCase" THEN Apply(s, "confirm") ELSE Apply(s, a)');
check("RoundTrip", "[] Third(p, a) ->", '[] a = "toggle" /\\ Len(p) = 5 -> SubSeq(p, 1, 4) [] Third(p, a) ->');

// Accept a forged repair or skip showing or acknowledging the test results.
for (const [action, context] of [
  ["fix", 's.mode = "first"'],
  ["compare", 's.step = "testCode"'],
  ["read", 's.step = "tests"'],
  ["rerun", 's.step = "mismatch"'],
  ["read", 's.step = "patch"'],
  ["merge", 's.step = "rechecked"'],
]) {
  check("RejectInvalid", "Third(prior, a) \\/ Apply(s, a) = s",
    'Third(prior, a) \\/ (Apply(s, a) = s /\\ ~(a = "' + action + '" /\\ ' + context + "))");
}

check("ReadOnly", 'IF s.step = "reflection" THEN s ELSE Apply(s, a)', "Apply(s, a)");
check("FreshAttempt", 'a = "restart" -> <<>>', 'a = "restart" -> p');
check("FreshAttempt", 'IF a = "restart" THEN Initial', 'IF a = "restart" THEN s');
check("ResetBarrier", 'next = s \\/ mode = "stale"', "next = s");
check("ResetBarrier", 'status\' = "stale"', 'status\' = IF state.step = "request" THEN "stale" ELSE "dirty"');
check("ResetBarrier", "ELSE IF a \\in Resets THEN same", "ELSE IF a \\in Resets THEN Snapshot(next, changed, d, mode)");
check("FailureSafety", 'Snapshot(next, changed, d, "dirty")',
  'Snapshot(next, changed, IF a = "required" THEN changed ELSE d, "dirty")');
check("FailureSafety", "Snapshot(next, changed, d, mode)", "same");
check("RejectInvalid", "IN IF s = Invalid \\/ a",
  "IN IF s = Invalid /\\ Len(p) > 2 THEN Initial ELSE IF s = Invalid \\/ a");
check("CommitForward", 'Snapshot(next, changed, changed, "clean")',
  'Snapshot(next, changed, changed, IF a = "required" THEN "dirty" ELSE "clean")');

// Keep each guard intact so that negating an expectation also tests reachability.
const spots = [...files.get("ProgressSpots.tla").matchAll(/^(Spot\w+) == \w+ => \w+$/gm)];
assert.equal(spots.length, 7);
for (const [line, name] of spots) {
  check(name, line, line.replace("=> ", "=> ~"), "ProgressSpots", "ProgressSpots.tla");
}
