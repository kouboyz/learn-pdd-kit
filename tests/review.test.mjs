import assert from "node:assert/strict";
import test from "node:test";
import { advance, initialState } from "../src/lib/review.ts";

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
