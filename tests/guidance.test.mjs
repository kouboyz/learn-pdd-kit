import assert from "node:assert/strict";
import test from "node:test";
import { predictionContext } from "../src/data/checks.ts";
import { guidance, stages } from "../src/data/guidance.ts";
import { advance, initialState } from "../src/lib/review.ts";

test("each screen has a request example and a versioned official reference", () => {
  for (const [step, { prompt, explanation, source }] of Object.entries(guidance)) {
    assert.ok(prompt.trim() && explanation.trim(), step);
    assert.match(source, /^https:\/\/github\.com\/githubnext\/pdd-kit\/blob\/0\.0\.13\/[\w/-]+\.md#[\w-]+$/, step);
  }
});

test("the exercise explains the deliberately flawed decision without disclosing results", () => {
  for (const label of ["PR", "全員を拒否", "モデル", "仕様"]) assert.ok(predictionContext.includes(label));
  for (const step of ["request", "intent", "spec", "predict"]) {
    const { prompt, explanation } = guidance[step];
    const text = prompt + explanation + (step === "predict" ? predictionContext : "");
    assert.doesNotMatch(text, /PASS|COUNTEREXAMPLE|反例|matches|allowed|条件を満たす|条件に違反/);
    if (step !== "predict") assert.doesNotMatch(text, /全員/);
  }
});

test("progress follows the active screen through comparison, early merge and retries", () => {
  assert.deepEqual(stages, ["依頼", "意図", "仕様", "モデル検査", "PR判断", "振り返り"]);
  let state = initialState;
  const position = () => stages.indexOf(guidance[state.step].stage) + 1;
  const move = (action, expected) => {
    const next = advance(state, action);
    assert.notEqual(next, state, action);
    state = next;
    assert.equal(position(), expected, action);
  };

  assert.equal(position(), 1);
  move("send", 2);
  move("required", 3);
  move("confirm", 4);
  move("pass", 4);
  move("reconsider", 2);
  move("unspecified", 3);
  move("confirm", 4);
  move("violation", 4);
  move("toggle", 4);
  move("fix", 4);
  move("compare", 5);
  assert.equal(state.step, "mismatch");
  move("repair", 5);
  assert.equal(state.step, "patch");
  move("rerun", 5);
  assert.equal(state.step, "rechecked");
  move("review", 5);
  move("earlyMerge", 5);
  move("ask", 5);
  assert.equal(state.step, "testCode");
  move("runTests", 5);
  assert.equal(state.step, "tests");
  move("read", 5);
  assert.equal(state.step, "decide");
  move("hold", 6);
  move("restart", 1);
});
