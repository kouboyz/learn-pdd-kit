-------------------------- MODULE MCProgress --------------------------
EXTENDS Progress
VARIABLES checkpoint, invalidated
Rules == INSTANCE ProgressSpec WITH screen <- state, local <- path, durable <- saved,
    access <- status, Empty <- Initial, Inputs <- Actions, Restore <- Decode,
    Accepted <- Valid, Submit <- Edit, Advance <- Apply
Facts == {path[i] : i \in 1..Len(path)}
Lesson == INSTANCE ReviewSpec WITH s <- state, events <- Facts, Move <- Apply,
    Inputs <- Actions, Rows <- VisibleRecords, OffersFix <- CanFix

\* Monitor the last durable choice and external resets independently of
\* the contents of the storage key and the active reader's access flags.
Begin == Start /\ checkpoint = Initial /\ invalidated = FALSE
Interact(a, ok) ==
    /\ Update(a, ok)
    /\ UNCHANGED invalidated
    /\ checkpoint' = IF ok /\ status \in {"clean", "dirty"} /\ Move(state, a) # state
                        THEN Move(state, a) ELSE checkpoint

Step ==
    \/ \E a \in Actions, ok \in BOOLEAN : Interact(a, ok)
    \/ (Reload \/ Denied) /\ UNCHANGED checkpoint /\ invalidated' = FALSE
    \/ OtherReset /\ checkpoint' = Initial /\ invalidated' = TRUE

Checkpoint == Rules!Checkpoint
RoundTrip == Rules!RoundTrip
CommitForward == Rules!CommitForward
RejectInvalid == Rules!RejectInvalid
ReadOnly == Rules!ReadOnly
ResetBarrier == Rules!ResetBarrier
FreshAttempt == Rules!FreshAttempt
FailureSafety == Rules!FailureSafety

\* Reuse the Phase 4-A invariants with the current attempt's own history.
LessonOrder ==
    /\ Lesson!KeepChoices /\ Lesson!RepairOrder /\ Lesson!DecisionOrder
    /\ Lesson!StageActions /\ Lesson!RecordList /\ Lesson!RepairOffer
========================================================================
