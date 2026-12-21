--------------------------- MODULE Replay ---------------------------
EXTENDS Progress, Observed
VARIABLES trial, cursor
Trial == Trials[trial]
Event == Trial[cursor + 1]
Before == Samples[Event[1]]
After == Samples[Trial[cursor + 2][1]]

\* Check the stored path on entry and after every action, including failed writes.
Restorable(sample, index) ==
  /\ Valid(sample.stored)
  /\ Decode(sample.stored) = Restored[index]
  /\ Valid(sample.actions)
  /\ Decode(sample.actions) = sample.screen

ReplayInit ==
  /\ trial \in 1..Len(Trials)
  /\ cursor = 0
  /\ state = Before.screen /\ path = Before.actions
  /\ saved = Before.stored /\ status = Before.access

ObservedAction(e) ==
  CASE e[2] = "reload" -> Reload
    [] e[2] = "denied" -> Denied
    [] e[2] = "external" -> OtherReset
    [] OTHER -> Update(e[2], e[3])

\* A weakened model might also accept the wrong screen, path, write or access flag.
\* Anchor all primed variables in a candidate, then ask the actual model action.
Agrees(e, t) ==
  /\ state' = t.screen /\ path' = t.actions
  /\ saved' = t.stored /\ status' = t.access
  /\ ObservedAction(e)

Other(p) == IF p = <<>> THEN <<"send">> ELSE <<>>
RejectAlternatives(e, target) ==
  /\ ~ENABLED Agrees(e, [target EXCEPT !.screen = Decode(Other(target.actions))])
  /\ ~ENABLED Agrees(e, [target EXCEPT !.actions = Other(@)])
  /\ ~ENABLED Agrees(e, [target EXCEPT !.stored = Other(@)])
  /\ ~ENABLED Agrees(e, [target EXCEPT !.access = IF @ = "clean" THEN "dirty" ELSE "clean"])

\* Use the longest observed successful path as the length boundary. The
\* external reset models invalidating a reader with a writable baseline.
MatchesProtocol ==
  /\ Actions = Inputs
  /\ (Before.actions = <<>> /\ Before.access = "clean" => Start)
  /\ (ENABLED OtherReset) = (Before.access \in {"clean", "dirty"})
  /\ WithinLimit(Before.actions)
  /\ WithinLimit(Append(Before.actions, "send")) = (Len(Before.actions) < Longest)

\* The JS runner requires the final cursor for EVERY trial in the state dump.
ReplayNext ==
  \/ /\ cursor < Len(Trial) - 1
     /\ MatchesProtocol
     /\ cursor = 0 => Restorable(Before, Event[1])
     /\ \E e \in {Event}, target \in {After} :
           /\ Agrees(e, target)
           \* Under ENABLED, TLC repeatedly expands the recursive decoder.
           \* Check alternate reload outcomes on short paths and exact matches on every path.
           /\ (e[2] # "reload" \/ Len(saved) <= 1) => RejectAlternatives(e, target)
     /\ Restorable(After, Trial[cursor + 2][1])
     /\ Event[2] \in Actions => Valid(Append(Before.actions, Event[2])) = Event[4]
     /\ cursor' = cursor + 1
     /\ UNCHANGED trial
  \/ UNCHANGED <<state, path, saved, status, cursor, trial>>

InBounds == cursor \in 0..(Len(Trial) - 1)
======================================================================
