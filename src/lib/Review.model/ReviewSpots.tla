--------------------------- MODULE ReviewSpots ---------------------------
EXTENDS ReviewClients

\* For a negative check, negate only the expectation. This keeps
\* the example's starting point and rules out a vacuous initial failure.

TestScope == state = Apply(Apply(Initial, "send"), "unspecified")

\* Same login rule and prediction, with or without the capitalized password.
ReportFor(choice, expected) ==
    LET predict == Apply(state, choice)
        first == Apply(predict, "pass")
        compared == Apply(first, "toggle")
        fixed == Apply(compared, "fix")
        pr == Apply(fixed, "review")
        code == Apply(pr, "ask")
        examples == Apply(code, "runTests")
        mismatch == Apply(examples, "compare")
        patch == Apply(mismatch, "repair")
        rerun == Apply(patch, "rerun")
        report == Apply(rerun, "read")
        result == Apply(report, "hold")
    IN  /\ predict.step = "predict" /\ Apply(predict, "reconsider").scope = "-"
        /\ pr.step = "review" /\ code.step = "testCode" /\ examples.step = "tests"
        /\ mismatch.step = "mismatch" /\ patch.step = "patch" /\ rerun.step = "rechecked"
        /\ report.step = "decide" /\ result.step = "reflection"
        /\ \A s \in {predict, first, compared, fixed, pr, code, examples, mismatch, patch, rerun, report, result} :
               s.scope = expected
        /\ Apply(result, "restart") = Initial

SelectedExamples ==
    /\ state.step = "spec" /\ state.scope = "-" /\ Initial.scope = "-"
    /\ ReportFor("confirm", "basic") /\ ReportFor("addCase", "case")

SpotTestScope == TestScope => SelectedExamples

RequiredFirst ==
    /\ state.step = "records" /\ state.mode = "first"
    /\ state.initialIntent = "required" /\ state.prediction = "pass"

MustCompare ==
    LET other == Apply(state, "toggle")
    IN  /\ VisibleRecords(state) = <<"required">>
        /\ ~CanFix(state) /\ Apply(state, "fix") = state
        /\ other.condition = "unspecified" /\ other.mode = "compare"
        /\ other.initialIntent = "required" /\ other.prediction = "pass"

SpotRequiredFirst == RequiredFirst => MustCompare

AddedRequirement ==
    /\ state.step = "records" /\ state.mode = "compare"
    /\ state.initialIntent = "unspecified" /\ state.prediction = "violation"
    /\ state.condition = "required"

KeepBothConditions ==
    LET repaired == Apply(state, "fix")
    IN  /\ VisibleRecords(state) = <<"unspecified", "required">> /\ CanFix(state)
        /\ repaired.mode = "fixed" /\ repaired.initialIntent = "unspecified"
        /\ repaired.prediction = "violation"
        /\ VisibleRecords(repaired) = <<"unspecified", "required", "fixed">>
        /\ Apply(repaired, "review").step = "review"

SpotAddedRequirement == AddedRequirement => KeepBothConditions

FinishReview(route, choice) ==
    LET code == Apply(state, "ask")
        examples == Apply(code, "runTests")
        mismatch == Apply(examples, "compare")
        patch == Apply(mismatch, "repair")
        rerun == Apply(patch, "rerun")
        ready == Apply(rerun, "read")
        result == Apply(ready, choice)
    IN  /\ Apply(state, "runTests") = state
        /\ code.step = "testCode"
        /\ examples.step = "tests" /\ Apply(examples, "repair") = examples
        /\ mismatch.step = "mismatch" /\ Apply(mismatch, "rerun") = mismatch
        /\ patch.step = "patch" /\ Apply(patch, "repair") = patch
        /\ rerun.step = "rechecked" /\ Apply(rerun, choice) = rerun
        /\ \A s \in {state, code, examples, mismatch, patch} :
               Apply(s, "read") = s /\ Apply(s, choice) = s
        /\ ready.step = "decide"
        /\ result.step = "reflection" /\ result.decision = choice
        /\ result.earlyMerge = route

EarlyAttempt ==
    /\ state.step = "gap"
    /\ state.initialIntent = "required" /\ state.prediction = "pass"

AskBeforeDeciding == Apply(state, "merge") = state /\ FinishReview("early", "hold")

SpotEarlyAttempt == EarlyAttempt => AskBeforeDeciding

DirectRequest ==
    /\ state.step = "review"
    /\ state.initialIntent = "unspecified" /\ state.prediction = "violation"

ConfirmBeforeMerging == FinishReview("direct", "merge")

SpotDirectRequest == DirectRequest => ConfirmBeforeMerging

ChangedMind ==
    /\ state.step = "reflection"
    /\ state.initialIntent = "required" /\ state.prediction = "pass"
    /\ state.earlyMerge = "early" /\ state.decision = "hold"

ClearAttempt == Apply(state, "restart") = Initial

SpotChangedMind == ChangedMind => ClearAttempt
=============================================================================
