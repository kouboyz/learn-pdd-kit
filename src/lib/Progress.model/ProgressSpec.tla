------------------------- MODULE ProgressSpec -------------------------
EXTENDS Naturals, Sequences
VARIABLES screen, local, durable, access, checkpoint, invalidated
CONSTANTS Empty, Inputs, Restore(_), Accepted(_), Submit(_, _, _, _, _, _), Advance(_, _)

Current == [screen |-> screen, actions |-> local, stored |-> durable, access |-> access]
Attempt(a, ok) == Submit(screen, local, durable, access, a, ok)

\* The saved attempt restores the last successful checkpoint even after later write failures.
Checkpoint ==
    /\ Accepted(durable) /\ Restore(durable) = checkpoint
    /\ (access = "clean" => local = durable /\ screen = checkpoint)

\* The in-memory path restores the exact page, including the first choices and comparison mode.
RoundTrip ==
    /\ Len(local) <= 12 /\ Accepted(local)
    /\ Restore(local) = screen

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
               => /\ ~Accepted(bad) /\ Restore(bad) = Empty
                  /\ \A b \in Inputs :
                         ~Accepted(Append(bad, b)) /\ Restore(Append(bad, b)) = Empty

\* Reading a completed attempt cannot change it, even when a hidden reconsider action is submitted.
ReadOnly ==
    screen.step = "reflection" =>
        \A a \in Inputs \ {"restart"} : Attempt(a, TRUE) = Current

\* Neither a stale reader nor a failed reset can overwrite an existing record.
ResetBarrier ==
    /\ (invalidated <=> access = "stale")
    /\ (access = "stale" => \A a \in Inputs : Attempt(a, TRUE) = Current)
    /\ (access # "denied" => \A a \in {"restart", "reconsider"} : Attempt(a, FALSE) = Current)

\* A confirmed restart saves only the initial page and reconsider keeps only the request.
FreshAttempt ==
    access \in {"clean", "dirty"} =>
        /\ Attempt("restart", TRUE) =
            [screen |-> Empty, actions |-> <<>>, stored |-> <<>>, access |-> "clean"]
        /\ (screen.initialIntent # "-" /\ screen.step # "reflection" =>
            Attempt("reconsider", TRUE) =
                [screen |-> [Empty EXCEPT !.step = "intent"], actions |-> <<"send">>,
                 stored |-> <<"send">>, access |-> "clean"])

\* Storage failure preserves the durable path and leaves accepted forward actions usable in memory.
FailureSafety ==
    /\ (access = "denied" =>
        \A a \in Inputs :
            LET t == Attempt(a, TRUE)
                goal == CASE a = "restart" -> Empty
                          [] screen.step = "reflection" -> screen
                          [] OTHER -> Advance(screen, a)
            IN /\ t.stored = durable /\ t.access = "denied" /\ t.screen = goal
               /\ t = Attempt(a, FALSE))
    /\ (access \in {"clean", "dirty"} =>
        \A a \in Inputs \ {"restart", "reconsider"} :
            LET t == Attempt(a, FALSE)
            IN /\ t.stored = durable /\ t.screen = Advance(screen, a)
               /\ (t.screen # screen => t.access = "dirty"))
========================================================================
