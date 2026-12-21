--------------------------- MODULE Progress --------------------------- \* synth: Proposed progress protocol.
\* synth: One page, one key and an external reset. A write is one serialized
\* synth: compare-and-set. A fresh revision is abstracted by a matching or
\* synth: stale reader. Identity collisions and unlocked races are outside.
\* synth: Paths are already parsed. JSON, version migration and ID checks are external.
\* synth: A denied page cannot write for its lifetime. Warnings are UI only.
EXTENDS Review, Naturals                                                \* synth: Use the Phase 4-A reducer.
VARIABLES path, saved, status                                           \* synth: In-memory path, durable path and reader status.
Resets == {"restart", "reconsider"}                                    \* synth: Neither command is stored verbatim.
Move(s, a) ==                                                          \* synth: Add page-level guards around the reducer.
    IF a = "restart" THEN Initial                                      \* synth: An explicit confirmed reset can start over mid-lesson.
    ELSE IF s.step = "reflection" THEN s ELSE Apply(s, a)               \* synth: Completed attempts only support reading or reset.

\* synth: In a valid prefix comparisons are consecutive and occur only in records.
Third(p, a) ==                                                         \* synth: A third comparison is redundant.
    a = "toggle" /\ SelectSeq(p, LAMBDA x : x = "toggle") = <<"toggle", "toggle">>  \* synth: Two flips already represented.
WithinLimit(p) == Len(p) <= 16                                         \* synth: Bound even malformed input before replay.
Encode(p, a) ==                                                        \* synth: Only called on accepted actions.
    CASE a = "restart" -> <<>>                                         \* synth: Clear the entire attempt.
      [] a = "reconsider" -> <<"send">>                                \* synth: Keep the request only.
      [] Third(p, a) -> SubSeq(p, 1, Len(p)-1)                         \* synth: Three toggles have the effect of one.
      [] OTHER -> Append(p, a)                                         \* synth: Keep every other accepted action.

Invalid == [Initial EXCEPT !.step = "invalid"]                         \* synth: Distinguish rejection from a valid empty path.
RECURSIVE Replay(_)                                                    \* synth: Replay each saved prefix in order.
Replay(p) ==                                                           \* synth: Any bad step invalidates the entire path.
    IF p = <<>> THEN Initial                                           \* synth: An empty attempt is valid.
    ELSE IF ~WithinLimit(p) THEN Invalid                                   \* synth: Maximum length of a normalized attempt.
    ELSE LET prior == SubSeq(p, 1, Len(p)-1)                           \* synth: Previous prefix.
             s == Replay(prior)                                        \* synth: Retain any earlier rejection.
             a == p[Len(p)]                                            \* synth: Last input.
         IN IF s = Invalid \/ a \notin Actions \/ a \in Resets         \* synth: Reject out-of-band commands.
               \/ Third(prior, a) \/ Apply(s, a) = s                   \* synth: Reject uncompressed or ignored commands.
            THEN Invalid ELSE Apply(s, a)                              \* synth: Derive the page from the input.
Valid(p) == Replay(p) # Invalid                                        \* synth: Does the record pass validation?
Decode(p) == IF Valid(p) THEN Replay(p) ELSE Initial                   \* synth: Never restore only a prefix.

Snapshot(s, p, d, mode) ==                                             \* synth: Result of a synchronous update.
    [screen |-> s, actions |-> p, stored |-> d, access |-> mode]        \* synth: Revisions and the actual DOM are abstracted.
Edit(s, p, d, mode, a, ok) ==                                          \* synth: ok represents a successful storage operation.
    LET next == Move(s, a)                                             \* synth: Evaluate the current action.
        changed == Encode(p, a)                                        \* synth: Canonical candidate to save.
        same == Snapshot(s, p, d, mode)                                \* synth: Nothing committed.
    IN IF next = s \/ mode = "stale" THEN same                         \* synth: Ignore invalid actions and outdated readers.
       ELSE IF mode = "denied" THEN Snapshot(next, changed, d, mode)   \* synth: Memory only when the original key was unreadable.
       ELSE IF ok THEN Snapshot(next, changed, changed, "clean")       \* synth: Commit the complete new path in one write.
       ELSE IF a \in Resets THEN same                                 \* synth: Do not signal success on a failed reset.
       ELSE Snapshot(next, changed, d, "dirty")                        \* synth: Retry the full path at the next action.

Start == Init /\ path = <<>> /\ saved = <<>> /\ status = "clean"       \* synth: Empty durable slot.
Update(a, ok) ==                                                       \* synth: One serialized submission.
    LET result == Edit(state, path, saved, status, a, ok)              \* synth: A waiting reader may already be stale.
    IN (state' = result.screen /\ path' = result.actions)             \* synth: New in-memory attempt.
       /\ (saved' = result.stored /\ status' = result.access)          \* synth: New durable attempt and reader status.
Reload ==                                                              \* synth: Reopen the latest readable attempt.
    (state' = Decode(saved) /\ path' = saved)                          \* synth: All writes emit valid paths.
    /\ (status' = "clean" /\ UNCHANGED saved)                          \* synth: Reading does not write.
Denied ==                                                              \* synth: Opening the key failed.
    (state' = Initial /\ path' = <<>>)                                 \* synth: Start without a trusted baseline.
    /\ (status' = "denied" /\ UNCHANGED saved)                         \* synth: Existing storage is preserved.
OtherReset ==                                                          \* synth: Another tab committed a fresh empty attempt.
    status \in {"clean", "dirty"}                                      \* synth: Invalidate a reader with an earlier revision.
    /\ (saved' = <<>> /\ status' = "stale")                           \* synth: A stale tab cannot rewrite that attempt.
    /\ UNCHANGED <<state, path>>                                       \* synth: Consider a tab before its next refresh.
======================================================================== \* synth: End of the proposed protocol.
