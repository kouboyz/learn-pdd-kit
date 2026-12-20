import assert from "node:assert/strict";
import test from "node:test";
import { checks, counterexample } from "../src/data/checks.ts";
import { advance, initialState, visibleRecords } from "../src/lib/review.ts";

test("the learner must send the request before answering", () => {
  assert.equal(advance(initialState, "required"), initialState);
  assert.equal(advance(initialState, "unspecified"), initialState);
  assert.equal(advance(initialState, "reconsider"), initialState);
  assert.deepEqual(advance(initialState, "send"), { step: "intent" });
});

for (const intent of ["required", "unspecified"]) {
  test(`the answer records the ${intent} intent without scoring`, () => {
    const question = advance(initialState, "send");
    const answer = advance(question, intent);
    assert.deepEqual(answer, { step: "spec", initialIntent: intent });
    assert.equal(advance(answer, "send"), answer);
    assert.equal(advance(answer, "required"), answer);
    assert.equal(advance(answer, "unspecified"), answer);
    assert.deepEqual(initialState, { step: "request" });
  });

  test(`revisiting the question discards the ${intent} specification`, () => {
    const spec = advance(advance(initialState, "send"), intent);
    const reset = advance(spec, "reconsider");
    assert.deepEqual(reset, { step: "intent" });
    const other = intent === "required" ? "unspecified" : "required";
    assert.deepEqual(advance(reset, other), { step: "spec", initialIntent: other });
    assert.deepEqual(advance(reset, intent), spec);
  });
}

test("the three records and counterexample match docs/vision.md", () => {
  assert.deepEqual(Object.values(checks), [
    { decision: "全員を拒否", conditions: "違えば拒否", result: "PASS" },
    { decision: "全員を拒否", conditions: "違えば拒否、正しければ許可", result: "COUNTEREXAMPLE" },
    { decision: "一致したときだけ許可", conditions: "違えば拒否、正しければ許可", result: "PASS" },
  ]);
  assert.equal(counterexample.input, "matches = TRUE");
  assert.equal(counterexample.output, "allowed = FALSE");
});

for (const intent of ["required", "unspecified"]) {
  for (const prediction of ["pass", "violation"]) {
    test(`${intent}, predicting ${prediction}: compare both specifications before fixing`, () => {
      const spec = advance(advance(initialState, "send"), intent);
      const predict = advance(spec, "confirm");
      const first = advance(predict, prediction);
      const other = advance(first, "toggle");
      const restored = advance(other, "toggle");
      const weak = intent === "required" ? other : restored;
      const strong = intent === "required" ? restored : other;
      const fixed = advance(strong, "fix");

      assert.equal(advance(spec, prediction), spec);
      assert.equal(advance(predict, "toggle"), predict);
      assert.deepEqual(visibleRecords(predict), []);
      assert.deepEqual(visibleRecords(first), [intent]);
      assert.equal(checks[visibleRecords(first)[0]].result, intent === "required" ? "COUNTEREXAMPLE" : "PASS");
      assert.equal(advance(first, prediction), first);
      assert.equal(weak.condition, "unspecified");
      assert.equal(strong.condition, "required");
      assert.deepEqual(visibleRecords(other), ["unspecified", "required"]);
      assert.deepEqual(visibleRecords(restored), ["unspecified", "required"]);
      assert.deepEqual(advance(weak, "toggle"), strong);
      for (const early of [spec, predict, first, weak]) {
        assert.equal(advance(early, "fix"), early);
      }
      assert.deepEqual(visibleRecords(fixed), ["unspecified", "required", "fixed"]);
      assert.equal(fixed.condition, "required");
      assert.equal(advance(fixed, "toggle"), fixed);
      for (const state of [first, other, restored, fixed]) {
        assert.equal(state.initialIntent, intent);
        assert.equal(state.prediction, prediction);
      }
      for (const state of [predict, first, other, restored, fixed]) {
        const reset = advance(state, "reconsider");
        assert.deepEqual(reset, { step: "intent" });
        assert.deepEqual(visibleRecords(reset), []);
        assert.deepEqual(advance(reset, intent), spec);
      }
    });
  }
}
