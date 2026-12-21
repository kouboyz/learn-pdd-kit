import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const files = new Map(readdirSync(import.meta.dirname)
  .filter((name) => /\.(tla|cfg)$/.test(name))
  .map((name) => [name, readFileSync(new URL(name, import.meta.url), "utf8")]));

// Keep the full configuration. The first failing invariant must match the mutation.
function check(module, invariant, file, before, after) {
  assert.equal(files.get(file).split(before).length, 2, "Expected one occurrence of " + before);
  const dir = mkdtempSync(join(tmpdir(), "review-negative-"));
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
    // CanFinish evaluates concrete paths from the initial state. All other
    // counterexamples must reach a later state, including the negated SPOTs.
    const steps = trace.match(/^ +\d+\. /gm)?.length ?? 0;
    if (status !== 1 || verdict?.[1] !== invariant || !/^exit 12$/m.test(stdout)
      || (invariant === "CanFinish" ? steps !== 1 : steps < 2)
      || /^(ERROR|UNCHECKED|PASS):/m.test(stdout + stderr)) {
      throw new Error("Expected " + invariant + " (CLI 1, TLC 12). Got " + status + "\n" + stdout + stderr);
    }
    console.log(trace + "\nCLI 1, TLC 12");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

check("MCReview", "KeepChoices", "Review.tla",
  "!.condition = condition]", "!.condition = condition, !.initialIntent = condition]");
check("MCReview", "KeepChoices", "Review.tla",
  '!.step = "rechecked"]', '!.step = "rechecked", !.scope = "basic"]');
check("MCReview", "StageActions", "Review.tla",
  'a = "fix" /\\ CanFix(s)', 'a = "fix" /\\ s.condition = "required"');
check("MCReview", "DecisionOrder", "Review.tla",
  '!.step = "testCode",', '!.step = "tests",');
check("MCReview", "DecisionOrder", "Review.tla",
  '!.step = "tests"]', '!.step = "decide"]');
check("MCReview", "DecisionOrder", "Review.tla",
  '!.step = "mismatch"]', '!.step = "patch"]');
check("MCReview", "DecisionOrder", "Review.tla",
  '!.step = "patch"]', '!.step = "rechecked"]');
check("MCReview", "DecisionOrder", "Review.tla",
  '!.step = "rechecked"]', '!.step = "decide"]');
check("MCReview", "CleanStart", "Review.tla",
  "THEN Initial ", "THEN [Initial EXCEPT !.initialIntent = s.initialIntent] ");
check("ReviewSpots", "CanFinish", "Review.tla",
  's.step = "decide"',
  's.step = "decide" /\\ ~(s.initialIntent = "required" /\\ s.prediction = "violation"' +
  ' /\\ s.scope = "case" /\\ s.earlyMerge = "direct" /\\ a = "hold")');

// Negate the expected result, keeping each example's guard intact.
const spots = [...files.get("ReviewSpots.tla").matchAll(/^(Spot\w+) == \w+ => \w+$/gm)];
assert.equal(spots.length, 6);
for (const [line, name] of spots) {
  check("ReviewSpots", name, "ReviewSpots.tla", line, line.replace("=> ", "=> ~"));
}
