// Run after npm run build with node --test tests/built-guidance.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { predictionContext } from "../src/data/checks.ts";
import { guidance, stages } from "../src/data/guidance.ts";

const review = readFileSync(new URL("../dist/review/index.html", import.meta.url), "utf8");
const sections = new Map(
  Array.from(review.matchAll(/<section\b[^>]*\sid=["']([^"']+)["'][^>]*>(.*?)<\/section>/gs),
    ([, id, html]) => [id, html]),
);
const title = "PDD Kitではどうする？";

for (const [step, { stage, prompt, explanation, source }] of Object.entries(guidance)) {
  test(`built ${step} shows progress and one collapsed guide`, () => {
    const html = sections.get(step);
    assert.ok(html, `Missing exercise section: ${step}`);
    const text = html.replace(/<[^>]*>/g, "").replace(/\s+/g, "");
    assert.ok(text.includes(`演習${stages.indexOf(stage) + 1}/${stages.length}${stage}`));
    const details = (html.match(/<details\b.*?<\/details>/gs) ?? [])
      .filter((part) => part.match(/<summary\b[^>]*>(.*?)<\/summary>/s)?.[1].trim() === title);
    assert.equal(details.length, 1);
    assert.doesNotMatch(details[0], /^<details\b[^>]*\sopen(?=[\s=>])/);
    for (const value of [prompt, explanation, source]) {
      assert.ok(details[0].includes(value), `Missing guidance: ${value}`);
    }
  });
}

test("the prediction rationale is outside the collapsed guides", () => {
  const prediction = sections.get("predict").replace(/<details\b.*?<\/details>/gs, "");
  assert.ok(prediction.replace(/<[^>]*>/g, "").includes(predictionContext.join("")));
});
