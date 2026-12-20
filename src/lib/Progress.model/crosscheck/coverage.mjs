import assert from "node:assert/strict";
import { run } from "node:test";
import { fileURLToPath } from "node:url";

// Measure the same TypeScript calls without starting a second TLC run.
const tests = run({
  files: [fileURLToPath(new URL("replay.mjs", import.meta.url))],
  argv: ["--record-only"],
  coverage: true,
  coverageIncludeGlobs: ["**/src/lib/progress.ts"],
});
for await (const { type, data } of tests) {
  if (type === "test:fail") throw data.details.error;
  if (type === "test:coverage") {
    const source = fileURLToPath(new URL("../../progress.ts", import.meta.url));
    const file = data.summary.files.find(({ path }) => path === source);
    assert(file?.totalLineCount > 0);
    console.log(file.coveredLinePercent);
  }
}
