import assert from "node:assert/strict";
import test from "node:test";
import { checks, counterexample } from "../src/data/checks.ts";
import { extendedTests, matchingTests, registeredValue, testPlans } from "../src/data/mergeReview.ts";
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
    { label: "ケース01 元の依頼だけ", decision: "全員を拒否", conditions: "違えば拒否", result: "PASS" },
    { label: "ケース02 条件を追加", decision: "全員を拒否", conditions: "違えば拒否、正しければ許可", result: "COUNTEREXAMPLE" },
    { label: "ケース03 判定を修正", decision: "一致したときだけ許可", conditions: "違えば拒否、正しければ許可", result: "PASS" },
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
      for (const early of [spec, predict, first, weak, strong]) {
        assert.equal(advance(early, "review"), early);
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

test("the added matching test alone exposes a case-insensitive comparison", () => {
  assert.equal(registeredValue, "mugi42");
  const basic = [
    ["mugi42", true, true],
    ["mugi43", false, false],
  ];
  for (const [examples, code, results] of [
    [matchingTests, testPlans.basic.code, basic],
    [extendedTests, testPlans.case.code, [...basic, ["Mugi42", false, true]]],
  ]) {
    assert.deepEqual(examples.map(({ input, expected, actual }) => [input, expected, actual]), results);
    assert.equal(code.match(/^test\(/gm)?.length, examples.length);
    for (const { name, input, expected } of examples) {
      assert.ok(code.includes(`test('${name}'`));
      assert.ok(code.includes(`match(saved, '${input}')\n  assert.strictEqual(ok, ${expected})`));
    }
  }
});

function checkReviewPath({ initialIntent, choice, scope, prediction, earlyMerge, decision }) {
  const spec = ["send", initialIntent].reduce(advance, initialState);
  const predict = advance(spec, choice);
  const first = advance(predict, prediction);
  const compared = advance(first, "toggle");
  const strong = initialIntent === "required" ? advance(compared, "toggle") : compared;
  const fixed = advance(strong, "fix");
  const review = advance(fixed, "review");
  const request = earlyMerge ? advance(review, "earlyMerge") : review;
  const code = advance(request, "ask");
  const tests = advance(code, "runTests");
  const mismatch = advance(tests, "compare");
  const patch = advance(mismatch, "repair");
  const rechecked = advance(patch, "rerun");
  const decide = advance(rechecked, "read");
  const end = advance(decide, decision);

  const session = { initialIntent, scope, prediction };
  const attempt = { ...session, earlyMerge };
  assert.deepEqual(predict, { step: "predict", initialIntent, scope });
  assert.deepEqual(review, { step: "review", ...session });
  assert.deepEqual(request, { step: earlyMerge ? "gap" : "review", ...session });
  assert.deepEqual(code, { step: "testCode", ...attempt });
  assert.deepEqual(tests, { step: "tests", ...attempt });
  assert.deepEqual(mismatch, { step: "mismatch", ...attempt });
  assert.deepEqual(patch, { step: "patch", ...attempt });
  assert.deepEqual(rechecked, { step: "rechecked", ...attempt });
  assert.deepEqual(decide, { step: "decide", ...attempt });
  assert.deepEqual(end, { step: "reflection", ...attempt, decision });

  assert.equal(advance(fixed, "ask"), fixed);
  assert.equal(advance(request, "runTests"), request);
  assert.equal(advance(code, "ask"), code);
  assert.equal(advance(tests, "runTests"), tests);
  assert.equal(advance(tests, "repair"), tests);
  assert.equal(advance(mismatch, "rerun"), mismatch);
  assert.equal(advance(patch, "repair"), patch);
  for (const before of [request, code, tests, mismatch, patch]) {
    assert.equal(advance(before, "read"), before);
  }
  for (const before of [fixed, review, request, code, tests, mismatch, patch, rechecked]) {
    assert.equal(advance(before, "restart"), before);
    assert.equal(advance(before, "merge"), before);
    assert.equal(advance(before, "hold"), before);
  }
  const later = [review, request, code, tests, mismatch, patch, rechecked, decide, end];
  for (const state of later) assert.equal(advance(state, "fix"), state);
  for (const state of [predict, first, compared, strong, fixed, ...later]) {
    assert.equal(state.scope, scope);
    assert.equal(advance(state, "addCase"), state);
    assert.equal(advance(state, "confirm"), state);
    assert.deepEqual(advance(state, "reconsider"), { step: "intent" });
  }
  const reset = advance(end, "restart");
  assert.deepEqual(reset, { step: "request" });
  const otherIntent = initialIntent === "required" ? "unspecified" : "required";
  assert.deepEqual(advance(advance(reset, "send"), otherIntent), {
    step: "spec",
    initialIntent: otherIntent,
  });
}

for (const [choice, scope] of [["confirm", "basic"], ["addCase", "case"]]) {
  for (const initialIntent of ["required", "unspecified"]) {
    for (const prediction of ["pass", "violation"]) {
      for (const earlyMerge of [true, false]) {
        for (const decision of ["merge", "hold"]) {
          const path = earlyMerge ? "early merge" : "direct request";
          test(`${initialIntent}, ${scope}, ${prediction}, ${path}: compare, repair and recheck before ${decision}`, () => {
            checkReviewPath({ initialIntent, choice, scope, prediction, earlyMerge, decision });
          });
        }
      }
    }
  }
}
