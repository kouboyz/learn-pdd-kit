--------------------------- MODULE Replay ---------------------------
EXTENDS Progress, Observed
VARIABLES trial, cursor
Trial == Trials[trial]
Before == Samples[Trial[cursor + 1][1]]
Event == Trial[cursor + 1]
After == Samples[Trial[cursor + 2][1]]

\* Check the stored path on entry and after every action, including failed writes.
Restorable(sample, index) ==
  /\ Valid(sample.stored)
  /\ Decode(sample.stored) = Restored[index]
  /\ Valid(sample.actions)
  /\ Decode(sample.actions) = sample.screen

ReplayInit ==
  /\ Start
  /\ trial \in 1..Len(Trials)
  /\ cursor = 0

\* The JS runner requires the final cursor for EVERY trial in the state dump.
ReplayNext ==
  \/ /\ cursor < Len(Trial) - 1
     /\ cursor = 0 => Restorable(Before, Event[1])
     /\ After = Edit(Before.screen, Before.actions, Before.stored, Before.access, Event[2], Event[3])
     /\ Restorable(After, Trial[cursor + 2][1])
     /\ Valid(Append(Before.actions, Event[2])) = Event[4]
     /\ cursor' = cursor + 1
     /\ UNCHANGED <<state, path, saved, status, trial>>
  \/ UNCHANGED <<state, path, saved, status, cursor, trial>>

InBounds == cursor \in 0..(Len(Trial) - 1)
======================================================================
