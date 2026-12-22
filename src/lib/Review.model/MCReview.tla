--------------------------- MODULE MCReview ---------------------------
EXTENDS Review
VARIABLE history
Intent(snapshot, facts) == INSTANCE ReviewSpec WITH s <- snapshot, events <- facts,
    Move <- Apply, Inputs <- Actions, Rows <- VisibleRecords, OffersFix <- CanFix

Start == Init /\ history = {}
Step == \E a \in Actions : Take(a) /\ history' = Intent(state, history)!Record(a)

KeepChoices == Intent(state, history)!KeepChoices
RepairOrder == Intent(state, history)!RepairOrder
DecisionOrder == Intent(state, history)!DecisionOrder
CleanStart == Intent(state, history)!CleanStart
StageActions == Intent(state, history)!StageActions
RecordList == Intent(state, history)!RecordList
RepairOffer == Intent(state, history)!RepairOffer

\* Probe the specification itself. Replaying only correct states cannot expose
\* a weakened rule that would also accept a contradictory account of the lesson.
Without(a) == history \ {a}
Ignore(s, a) == s
NoResponse == INSTANCE ReviewSpec WITH s <- state, events <- history,
    Move <- Ignore, Inputs <- Actions, Rows <- VisibleRecords, OffersFix <- CanFix

RejectWrongEvidence ==
    /\ \A a \in history \cap {"required", "unspecified", "pass", "violation", "confirm", "addCase"} :
           ~Intent(state, Without(a))!KeepChoices
    /\ \A a \in history \cap {"fix", "compare", "repair", "rerun", "toggle"} :
           ~Intent(state, Without(a))!RepairOrder
    /\ \A a \in history \cap {"review", "earlyMerge", "ask", "runTests", "read", "merge", "hold"} :
           ~Intent(state, Without(a))!DecisionOrder
    /\ \A a \in history \cap {"confirm", "addCase"} : ~Intent(state, Without(a))!StageActions
    /\ (state.step \in {"request", "intent"} =>
           ~Intent([state EXCEPT !.prediction = "pass"], history)!CleanStart)
    /\ (state.mode = "first" =>
           ~Intent([state EXCEPT !.condition = Apply(state, "toggle").condition], history)!RepairOrder)
    /\ (state.mode = "fixed" =>
           ~Intent([state EXCEPT !.condition = "unspecified"], history)!RepairOrder)

\* The right choices on the wrong page, stale fields, and ignored resets
\* must also fail even when the corresponding history is left intact.
RejectWrongState ==
    /\ (state.step = "spec" =>
           /\ ~Intent([state EXCEPT !.step = "intent"], history)!KeepChoices
           /\ ~Intent([state EXCEPT !.scope = "unknown"], history)!KeepChoices)
    /\ (state.scope # "-" =>
           ~Intent([state EXCEPT !.scope = "-"], history)!KeepChoices)
    /\ (state.step = "records" =>
           ~Intent([state EXCEPT !.step = "predict"], history)!KeepChoices)
    /\ (state.step = "mismatch" =>
           ~Intent([state EXCEPT !.step = "patch"], history)!RepairOrder)
    /\ (state.step = "patch" =>
           ~Intent([state EXCEPT !.step = "rechecked"], history)!RepairOrder)
    /\ (state.step = "rechecked" =>
           ~Intent([state EXCEPT !.step = "review"], history)!DecisionOrder)
    /\ (state.step = "review" =>
           ~Intent([state EXCEPT !.step = "testCode"], history)!DecisionOrder)
    /\ (state.step = "testCode" =>
           ~Intent([state EXCEPT !.step = "tests"], history)!DecisionOrder)
    /\ (state.step = "tests" =>
           ~Intent([state EXCEPT !.step = "decide"], history)!DecisionOrder)
    /\ (state.step = "reflection" =>
           ~Intent([state EXCEPT !.step = "decide"], history)!DecisionOrder)
    /\ (state.step # "records" =>
           ~Intent([state EXCEPT !.mode = "first"], history)!RepairOrder)
    /\ (state.initialIntent # "-" => ~NoResponse!CleanStart)
    /\ (state.mode = "compare" => ~NoResponse!RepairOrder)
    /\ ~Intent([Initial EXCEPT !.step = "unknown"], {})!StageActions
=============================================================================
