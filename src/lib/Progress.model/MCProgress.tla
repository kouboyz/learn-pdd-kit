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

\* Test the specification against inconsistent observations as well as good runs.
Rejects(p, d, revoked) == INSTANCE ProgressSpec WITH screen <- state, local <- p,
    durable <- d, access <- status, invalidated <- revoked, Empty <- Initial,
    Inputs <- Actions, Restore <- Decode, Accepted <- Valid, Submit <- Edit, Advance <- Apply
RejectWrongRecord ==
    /\ ~Rejects(path, saved, ~invalidated)!ResetBarrier
    /\ ~Rejects(Append(path, "unknown"), saved, invalidated)!RoundTrip
    /\ ~Rejects(path, Append(saved, "unknown"), invalidated)!Checkpoint
    /\ (Len(path) = 13 => ~Rules!Fits(Append(path, "send")))
    /\ (status = "clean" /\ path # <<>> =>
        /\ ~Rejects(<<>>, saved, invalidated)!Checkpoint
        /\ ~Rejects(<<>>, saved, invalidated)!RoundTrip)

\* Try a writer ignoring the revision and storage errors and a reader that
\* accepts every input. Each broken contract must be rejected separately.
Blind(s, p, d, mode, a, ok) ==
    IF mode = "stale" /\ ~ok THEN Snapshot(s, p, d, mode)
    ELSE Edit(s, p, d, "clean", a, TRUE)
Reject(s, p, d, mode, a, ok) == Snapshot(s, p, d, mode)
Forget(s, p, d, mode, a, ok) ==
    LET t == Edit(s, p, d, mode, a, ok)
    IN IF ok THEN t ELSE [t EXCEPT !.actions = <<>>]
AcceptAll(p) == TRUE
Probe(Write(_, _, _, _, _, _)) == INSTANCE ProgressSpec WITH screen <- state, local <- path,
    durable <- saved, access <- status, Empty <- Initial, Inputs <- Actions, Restore <- Decode,
    Accepted <- AcceptAll, Submit <- Write, Advance <- Apply
RejectWrongUpdates ==
    /\ (status = "clean" /\ state.step = "intent" =>
        /\ ~Probe(Blind)!RejectInvalid /\ ~Probe(Blind)!ResetBarrier
        /\ ~Probe(Reject)!FreshAttempt /\ ~Probe(Blind)!FailureSafety
        /\ ~Probe(Reject)!FailureSafety)
    /\ (status = "stale" => ~Probe(Blind)!ResetBarrier)
    /\ (status = "denied" /\ state.step = "request" =>
        ~Probe(Reject)!FailureSafety /\ ~Probe(Forget)!FailureSafety)
========================================================================
