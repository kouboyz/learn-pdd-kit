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

test("the browser lesson distinguishes recorded checks from simulated interactions", () => {
  for (const page of ["", "lessons/login/intro/", "lessons/login/", "review/", "hands-on/"]) {
    const html = readFileSync(new URL(`../dist/${page}index.html`, import.meta.url), "utf8");
    assert.doesNotMatch(html, /模擬/, page);
    if (page === "lessons/login/intro/") {
      assert.match(html, /対話.*照合テスト.*再現.*モデル検査.*証明.*単体テスト.*実行記録/s);
    }
  }
  assert.match(sections.get("tests"), /照合テストのシミュレーション結果/);
  assert.match(sections.get("decide"), /GitHubへの投稿やマージは行いません/);
});

test("the prediction rationale is outside the collapsed guides", () => {
  const prediction = sections.get("predict").replace(/<details\b.*?<\/details>/gs, "");
  assert.ok(prediction.replace(/<[^>]*>/g, "").includes(predictionContext));
});

test("one Rust login connects the plan, recorded proof, patch, tests and report", async () => {
  const { rustProof } = await import("../src/data/rustProof.ts");
  const { version } = await import("../src/data/pddKit.ts");
  const log = readFileSync(new URL(`../docs/examples/rust/replay-${version}.md`, import.meta.url), "utf8");
  const code = readFileSync(new URL("../docs/examples/rust/src/lib.rs", import.meta.url), "utf8");
  assert.match(sections.get("spec"), /plans\/login\.md.*src\/lib\.rs.*login.*Verus/s);
  const patch = sections.get("patch").replaceAll("&gt;", ">").replace(/<[^>]*>/g, "");
  const lines = code.split("\n");
  for (const index of [8, 9, 11, 13, 15]) {
    const line = lines[index].trim().replace(/\s+/g, "");
    assert.ok(patch.replace(/\s+/g, "").includes(line), line);
  }
  assert.match(patch, /−\s*false\s*\+\s*matches/);
  assert.equal(lines[13].trim(), "matches ==> allowed,");
  assert.equal(lines[15].trim(), "matches");
  for (const [step, outputs] of [
    ["mismatch", [rustProof.failureOutput, "src/lib.rs:14:9", "spot_match ... FAILED"]],
    ["rechecked", [rustProof.successOutput, rustProof.runtimeOutput]],
  ]) {
    const screen = sections.get(step).replaceAll("&gt;", ">");
    for (const output of [...outputs, rustProof.command, "cargo test --locked"]) {
      assert.ok(log.includes(output) && screen.includes(output), output);
    }
    assert.ok(screen.includes(rustProof.note));
    assert.match(screen, /Verus.*事前記録.*login.*src\/lib\.rs/s);
  }
  for (const step of ["decide", "reflection"]) {
    assert.match(sections.get(step), /モデル検査.*形式証明.*src\/lib\.rs.*login.*単体テスト.*仮定.*照合テスト.*シミュレーション.*対象外/s);
  }
  for (const html of sections.values()) assert.doesNotMatch(html, /login\.js|match\.test\.js|node --test|JavaScript/);
});
