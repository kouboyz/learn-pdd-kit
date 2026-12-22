------------------------ MODULE ProgressSpots ------------------------
EXTENDS Progress

\* Reach all successfully saved attempts. Probe failure and conflict outcomes
\* separately at each scenario, keeping the guard when negating its result.
Save == \E a \in Actions : Update(a, TRUE)
Submit(a, ok) == Edit(state, path, saved, status, a, ok)

SavedScope == path = <<"send", "unspecified">>

\* Reload at each IDE checkpoint, then confirm the report and final choice.
ResumeWith(choice, expected) ==
    LET predict == Submit(choice, TRUE)
        diff == predict.stored \o <<"pass", "toggle", "fix", "compare">>
        patch == Append(diff, "repair")
        fixed == Append(patch, "rerun")
        code == fixed \o <<"review", "ask">>
        tests == Append(code, "runTests")
        report == Edit(Decode(tests), tests, tests, "clean", "read", TRUE)
        result == Edit(Decode(report.stored), report.stored, report.stored, "clean", "hold", TRUE)
    IN /\ Decode(predict.stored).step = "predict"
       /\ Decode(diff).step = "mismatch" /\ Decode(patch).step = "patch"
       /\ Decode(fixed).step = "rechecked" /\ Decode(code).step = "testCode"
       /\ Decode(tests).step = "tests" /\ Decode(report.stored).step = "decide"
       /\ Decode(result.stored).step = "reflection" /\ Decode(result.stored).decision = "hold"
       /\ \A p \in {predict.stored, diff, patch, fixed, code, tests, report.stored, result.stored} :
              Decode(p).scope = expected

RestoreExamples ==
    /\ Decode(saved).scope = "-"
    /\ ResumeWith("confirm", "basic") /\ ResumeWith("addCase", "case")

SpotSavedScope == SavedScope => RestoreExamples

First == path = <<"send", "required", "confirm", "pass">>
NoShortcut ==
    /\ ~Valid(Append(saved, "fix"))
    /\ Decode(saved).mode = "first"
    /\ ~CanFix(Decode(saved))
SpotFirst == First => NoShortcut

Restored == path = <<"send", "required", "confirm", "pass", "toggle", "toggle">>
TwoToggles ==
    LET s == Decode(saved)
        third == Submit("toggle", TRUE)
    IN /\ s.initialIntent = "required" /\ s.prediction = "pass"
       /\ s.mode = "compare" /\ s.condition = "required" /\ CanFix(s)
       /\ third.stored = <<"send", "required", "confirm", "pass", "toggle">>
       /\ Decode(third.stored).condition = "unspecified"
SpotRestored == Restored => TwoToggles

ModelFixed == state.step = "records" /\ state.mode = "fixed"
ComparisonOrder ==
    LET diff == Append(saved, "compare")
        patch == Append(diff, "repair")
        fixed == Append(patch, "rerun")
        expected == [state EXCEPT !.mode = "-", !.condition = "-"]
    IN /\ Decode(diff) = [expected EXCEPT !.step = "mismatch"]
       /\ Decode(patch) = [expected EXCEPT !.step = "patch"]
       /\ Decode(fixed) = [expected EXCEPT !.step = "rechecked"]
       /\ \A p \in {saved, diff, patch} : ~Valid(Append(p, "review"))
       /\ Decode(Append(fixed, "review")) = [expected EXCEPT !.step = "review"]
SpotComparison == ModelFixed => ComparisonOrder

TestCode == state.step = "testCode"
MustShowResults ==
    LET shown == Submit("runTests", TRUE)
    IN /\ Decode(saved) = state
       /\ ~Valid(Append(saved, "read"))
       /\ Submit("read", TRUE) = Snapshot(state, path, saved, status)
       /\ Decode(shown.stored) = [state EXCEPT !.step = "tests"]
SpotTestCode == TestCode => MustShowResults

Awaiting == state.step = "tests" /\ state.earlyMerge = "direct"
NoDecision ==
    LET failed == Submit("read", FALSE)
        retry == Edit(failed.screen, failed.actions, failed.stored, failed.access, "hold", TRUE)
    IN /\ ~Valid(Append(saved, "merge")) /\ Decode(Append(saved, "merge")) = Initial
       /\ failed.stored = saved /\ failed.screen.step = "decide"
       /\ Decode(retry.stored).decision = "hold" /\ retry.access = "clean"
SpotAwaiting == Awaiting => NoDecision

Completed == state.step = "reflection" /\ state.decision = "merge" /\ state.earlyMerge = "early"
ReviewOrReset ==
    LET before == Snapshot(state, path, saved, status)
        clear == Submit("restart", TRUE)
        prior == SubSeq(path, 1, Len(path)-1)
        stale == Edit(Decode(prior), prior, clear.stored, "stale", "merge", TRUE)
    IN /\ Decode(saved) = state /\ Submit("reconsider", TRUE) = before
       /\ Submit("restart", FALSE) = before
       /\ clear = Snapshot(Initial, <<>>, <<>>, "clean")
       /\ Decode(prior).step = "decide" /\ stale.stored = <<>> /\ Decode(stale.stored) = Initial
SpotCompleted == Completed => ReviewOrReset
========================================================================
