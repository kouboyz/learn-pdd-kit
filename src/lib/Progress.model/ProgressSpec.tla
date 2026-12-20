------------------------- MODULE ProgressSpec -------------------------
EXTENDS Naturals, Sequences
VARIABLES screen, local, durable, access, checkpoint, invalidated
CONSTANTS Empty, Inputs, Restore(_), Accepted(_), Submit(_, _, _, _, _, _), Advance(_, _)

Current == [screen |-> screen, actions |-> local, stored |-> durable, access |-> access]
Attempt(a, ok) == Submit(screen, local, durable, access, a, ok)

\* The saved attempt restores the last successful checkpoint even after later write failures.
Checkpoint ==
    (Accepted(durable) /\ Restore(durable) = checkpoint)
      /\ (access = "clean" => <<local, screen>> = <<durable, checkpoint>>)

Fits(p) == Len(p) <= 12

\* The in-memory path restores the exact page, including the first choices and comparison mode.
RoundTrip ==
    (Fits(local) /\ Accepted(local)) /\ Restore(local) = screen

\* Every accepted forward action saves the complete new attempt on a successful write.
CommitForward ==
    access \in {"clean", "dirty"} =>
        \A a \in Inputs \ {"restart", "reconsider"} :
            LET t == Attempt(a, TRUE)
                goal == Advance(screen, a)
            IN IF goal = screen THEN t = Current
               ELSE t.screen = goal /\ t.access = "clean" /\ t.actions = t.stored

\* A rejected action, a reset command or a third toggle invalidates the whole saved path.
RejectInvalid ==
    access = "clean" =>
        \A a \in Inputs \cup {"unknown"} :
            LET bad == Append(local, a)
            IN (a \in {"restart", "reconsider"} \/ Advance(screen, a) = screen
                \/ (a = "toggle" /\ screen.mode = "compare" /\ screen.condition = screen.initialIntent))
               => \A p \in {bad} \cup {Append(bad, b) : b \in Inputs} :
                         <<Accepted(p), Restore(p)>> = <<FALSE, Empty>>

\* Reading a completed attempt cannot change it, even when a hidden reconsider action is submitted.
ReadOnly ==
    screen.step = "reflection" =>
        \A a \in Inputs \ {"restart"}, ok \in BOOLEAN : Attempt(a, ok) = Current

\* Neither a stale reader nor a failed reset can overwrite an existing record.
ResetBarrier ==
    (invalidated <=> access = "stale")
      /\ (access = "stale" => \A a \in Inputs, ok \in BOOLEAN : Attempt(a, ok) = Current)
      /\ (access # "denied" => \A a \in {"restart", "reconsider"} : Attempt(a, FALSE) = Current)

\* A confirmed restart saves only the initial page and reconsider keeps only the request.
FreshAttempt ==
    LET restart == [screen |-> Empty, actions |-> <<>>, stored |-> <<>>, access |-> "clean"]
        intent == [screen |-> [Empty EXCEPT !.step = "intent"], actions |-> <<"send">>,
                   stored |-> <<"send">>, access |-> "clean"]
    IN access \in {"clean", "dirty"} =>
        Attempt("restart", TRUE) = restart
          /\ (screen.initialIntent # "-" /\ screen.step # "reflection" =>
                  Attempt("reconsider", TRUE) = intent)

\* Storage failure preserves the durable path and leaves accepted forward actions usable in memory.
FailureSafety ==
    (access = "denied" =>
        \A a \in Inputs, ok \in BOOLEAN :
            LET t == Attempt(a, ok)
                goal == CASE a = "restart" -> Empty
                          [] screen.step = "reflection" -> screen
                          [] OTHER -> Advance(screen, a)
            IN <<t.stored, t.access, t.screen, t.actions>> =
               <<durable, "denied", goal, Attempt(a, ~ok).actions>>)
      /\ (access \in {"clean", "dirty"} =>
        \A a \in Inputs \ {"restart", "reconsider"} :
            LET t == Attempt(a, FALSE)
            IN <<t.stored, t.screen>> = <<durable, Advance(screen, a)>>
                 /\ (t.screen # screen => t.access = "dirty"))
========================================================================
