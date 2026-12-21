--------------------------- MODULE ReviewSpots ---------------------------
EXTENDS ReviewClients

\* For a negative check, negate only the expectation. This keeps
\* the example's starting point and rules out a vacuous initial failure.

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

EarlyAttempt ==
    /\ state.step = "gap"
    /\ state.initialIntent = "required" /\ state.prediction = "pass"

AskBeforeDeciding ==
    LET code == Apply(state, "ask")
        examples == Apply(code, "runTests")
        ready == Apply(examples, "read")
        result == Apply(ready, "hold")
    IN  /\ Apply(state, "merge") = state /\ Apply(state, "read") = state
        /\ Apply(state, "runTests") = state
        /\ code.step = "testCode" /\ Apply(code, "read") = code
        /\ Apply(code, "hold") = code
        /\ examples.step = "tests" /\ Apply(examples, "hold") = examples
        /\ ready.step = "decide"
        /\ result.step = "reflection" /\ result.decision = "hold"
        /\ result.earlyMerge = "early"

SpotEarlyAttempt == EarlyAttempt => AskBeforeDeciding

DirectRequest ==
    /\ state.step = "review"
    /\ state.initialIntent = "unspecified" /\ state.prediction = "violation"

ConfirmBeforeMerging ==
    LET code == Apply(state, "ask")
        examples == Apply(code, "runTests")
        ready == Apply(examples, "read")
        result == Apply(ready, "merge")
    IN  /\ Apply(state, "runTests") = state
        /\ code.step = "testCode" /\ Apply(code, "read") = code
        /\ Apply(code, "merge") = code
        /\ examples.step = "tests" /\ Apply(examples, "merge") = examples
        /\ ready.step = "decide"
        /\ result.step = "reflection" /\ result.decision = "merge"
        /\ result.earlyMerge = "direct"

SpotDirectRequest == DirectRequest => ConfirmBeforeMerging

ChangedMind ==
    /\ state.step = "reflection"
    /\ state.initialIntent = "required" /\ state.prediction = "pass"
    /\ state.earlyMerge = "early" /\ state.decision = "hold"

ClearAttempt == Apply(state, "restart") = Initial

SpotChangedMind == ChangedMind => ClearAttempt
=============================================================================
