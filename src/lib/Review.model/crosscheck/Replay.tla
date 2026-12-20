----------------------------- MODULE Replay -----------------------------
EXTENDS Naturals, Review, Observed

\* Each trace has its own initial state, even when the same path occurs twice.
VARIABLES traceId, position
Trace == Traces[traceId]

Matches(s, observation) ==
  /\ s = observation.value
  /\ VisibleRecords(s) = observation.visible
  /\ s.step = "records" => CanFix(s) = observation.canFix

ReplayInit ==
  /\ Init
  /\ traceId \in 1..Len(Traces)
  /\ position = 0

\* The last edge of each shortest-prefix trace covers one state/input pair.
\* Also reject alternative destinations among all observed states.
HasAlternative(a, expected) ==
  ENABLED (\E i \in 1..Len(Observations) :
    /\ state' = Observations[i].value
    /\ state' # expected
    /\ Take(a))

\* Only matching steps advance the cursor. A rejected input must stutter.
ReplayNext ==
  \/ /\ position < Len(Trace)
     /\ position = 0 => (Actions = Inputs /\ Matches(state, Observations[1]))
     /\ LET event == Trace[position + 1]
        IN /\ state' = Apply(state, event[1])
           /\ (Take(event[1]) <=> state' # state)
           /\ (state' # state => Next)
           /\ Matches(state', Observations[event[2]])
           /\ (position + 1 = Len(Trace) => ~HasAlternative(event[1], Observations[event[2]].value))
     /\ position' = position + 1
     /\ UNCHANGED traceId
  \/ UNCHANGED <<traceId, position, state>>

\* The harness checks for a reachable end position per trace in TLC's dump.
InBounds == position \in 0..Len(Trace)
=========================================================================
