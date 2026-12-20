import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { checks, counterexample } from "../src/data/checks.ts";
import { version } from "../src/data/pddKit.ts";

const cli = execFileSync("pdd-kit", ["--version"], { encoding: "utf8" }).trim();
console.log(cli);
assert.equal(cli, `pdd-kit ${version}`);

// Replay the files shipped in login-model.zip and compare with the lesson.
const cwd = new URL("../docs/examples/login/", import.meta.url);
for (const [file, check] of [
  ["01-weak.cfg", checks.unspecified],
  ["02-strong.cfg", checks.required],
  ["03-fixed.cfg", checks.fixed],
]) {
  const { error, status, stdout, stderr } = spawnSync("pdd-kit",
    ["tool", "tla", "tlc", "--config", file, "Login.tla"], { cwd, encoding: "utf8" });
  if (error) throw error;
  const trace = stdout.split("\n\n")[0];
  console.log(file, `(exit ${status})\n${trace}`);
  assert.equal(trace.split(":")[0], check.result, stdout + stderr);
  if (check.result === "PASS") {
    assert.equal(status, 0);
    assert.match(trace, /all 2 distinct reachable states/);
  } else {
    assert.equal(status, 1);
    assert.match(stdout, /^exit 12$/m);
    assert.match(trace, /^COUNTEREXAMPLE: invariant AllowMatch is violated/);
    assert.ok(trace.includes(counterexample.input) && trace.includes(counterexample.output));
  }
}
