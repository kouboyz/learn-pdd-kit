-------------------------- MODULE ReviewSpec --------------------------
EXTENDS Sequences
VARIABLES s, events
CONSTANTS Move(_, _), Inputs, Rows(_), OffersFix(_)

Answers == {"required", "unspecified"}
Forecasts == {"pass", "violation"}
Choices == {"merge", "hold"}
AfterRun == {"tests", "decide", "reflection"}
AfterRequest == {"testCode"} \cup AfterRun
AfterReview == {"review", "gap"} \cup AfterRequest
AfterRerun == {"rechecked"} \cup AfterReview
AfterRepair == {"patch"} \cup AfterRerun
AfterFix == {"mismatch"} \cup AfterRepair

\* Record accepted learner actions, independently of the reducer's fields.
\* Repeated comparisons need only a presence bit. Check each flip separately.
Record(a) ==
    CASE a = "restart" -> {}
      [] a = "reconsider" -> {"send"}
      [] OTHER -> events \cup {a}

Value(x) == {x} \ {"-"}
Blank(page) == [step |-> page, scope |-> "-", initialIntent |-> "-", prediction |-> "-",
                mode |-> "-", condition |-> "-", earlyMerge |-> "-", decision |-> "-"]

\* The first answer, planned test scope and prediction stay with the attempt through reflection.
KeepChoices ==
    /\ Value(s.initialIntent) = (events \cap Answers)
    /\ (s.scope = "case") <=> "addCase" \in events
    /\ (s.scope = "basic") <=> "confirm" \in events
    /\ (s.scope = "-") <=> s.step \in {"request", "intent", "spec"}
    /\ Value(s.prediction) = (events \cap Forecasts)
    /\ (s.step \in {"records"} \cup AfterFix) <=> s.prediction \in Forecasts
    /\ (s.step \in {"spec", "predict", "records"} \cup AfterFix) <=> s.initialIntent \in Answers

Compared == "toggle" \in events
Ready == s.step = "records" /\ Compared /\ s.condition = "required" /\ "fix" \notin events
InRecords == s.step = "records"

Selection ==
    LET expected == IF "fix" \in events THEN "fixed" ELSE IF Compared THEN "compare" ELSE "first"
        active == IF s.mode = "fixed" THEN s.condition = "required"
                  ELSE {s.condition, Move(s, "toggle").condition} = Answers
    IN s.mode = expected /\ active /\ (~Compared => s.condition = s.initialIntent)

\* Compare both specifications and fix the model before checking, repairing and rechecking the Rust function.
RepairOrder ==
    /\ (s.mode = "fixed" \/ s.step \in AfterFix) <=> "fix" \in events
    /\ (s.step \in AfterFix) <=> "compare" \in events
    /\ (s.step \in AfterRepair) <=> "repair" \in events
    /\ (s.step \in AfterRerun) <=> "rerun" \in events
    /\ ("fix" \in events => Compared)
    /\ IF InRecords THEN Selection ELSE s.mode = "-" /\ s.condition = "-"

\* Both routes return to the PR after the recheck and require the matching tests and report before the final choice.
DecisionOrder ==
    /\ (s.step \in AfterReview) <=> "review" \in events
    /\ (s.step \in AfterRequest) <=> "ask" \in events
    /\ (s.step \in AfterRun) <=> "runTests" \in events
    /\ (s.step \in {"decide", "reflection"}) <=> "read" \in events
    /\ (s.step = "reflection") <=> (s.decision \in Choices)
    /\ Value(s.decision) = (events \cap Choices)
    /\ s.earlyMerge = (IF "ask" \notin events THEN "-"
                       ELSE IF "earlyMerge" \in events THEN "early" ELSE "direct")
    /\ (s.step = "gap") <=> ("earlyMerge" \in events /\ "ask" \notin events)

\* Restart clears the attempt at reflection and reconsider returns to the question.
CleanStart ==
    LET restart == IF s.step = "reflection" THEN Blank("request") ELSE s
        reconsider == IF s.initialIntent \in Answers THEN Blank("intent") ELSE s
        clean == (events = {} <=> s = Blank("request")) /\ (events = {"send"} <=> s = Blank("intent"))
    IN Move(s, "restart") = restart /\ Move(s, "reconsider") = reconsider /\ clean

\* A syllabus of permitted inputs. Refusals must preserve the whole record.
Forward ==
    CASE s.step = "request" -> {"send"}
      [] s.step = "intent" -> Answers
      [] s.step = "spec" -> {"confirm", "addCase"}
      [] s.step = "predict" -> Forecasts
      [] InRecords -> IF s.mode = "fixed" THEN {"compare"}
                      ELSE IF Ready THEN {"toggle", "fix"} ELSE {"toggle"}
      [] s.step = "mismatch" -> {"repair"}
      [] s.step = "patch" -> {"rerun"}
      [] s.step = "rechecked" -> {"review"}
      [] s.step = "review" -> {"earlyMerge", "ask"}
      [] s.step = "gap" -> {"ask"}
      [] s.step = "testCode" -> {"runTests"}
      [] s.step = "tests" -> {"read"}
      [] s.step = "decide" -> Choices
      [] s.step = "reflection" -> {"restart"}
      [] OTHER -> {}

\* Only the actions available at this stage change the attempt.
StageActions ==
    LET enabled == {a \in Inputs : Move(s, a) # s}
        back == IF s.initialIntent \in Answers THEN {"reconsider"} ELSE {}
    IN  /\ enabled = Forward \cup back
        /\ Forward # {}
        /\ (s.step \in {"predict", "records"} \cup AfterFix) <=> (events \cap {"confirm", "addCase"} # {})

\* The record list grows from the original result to both specifications and then the repair.
RecordList ==
    Rows(s) = CASE ~InRecords -> <<>>
                [] "fix" \in events -> <<"unspecified", "required", "fixed">>
                [] Compared -> <<"unspecified", "required">>
                [] OTHER -> <<s.initialIntent>>

\* Repair is offered exactly when both specifications were compared and the stronger one is active.
RepairOffer == InRecords => (OffersFix(s) <=> Ready)
=============================================================================
