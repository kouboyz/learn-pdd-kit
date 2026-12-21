------------------------- MODULE ReviewClients -------------------------
EXTENDS Review

\* Construct witnesses. Every listed action must change the state.
RECURSIVE Reaches(_, _, _)
Reaches(s, path, goal) ==
    IF path = <<>> THEN s = goal
    ELSE LET a == Head(path)
             t == Apply(s, a)
         IN a \in Actions /\ t # s /\ Reaches(t, Tail(path), goal)

Complete(i, p, route, d) ==
    LET compare == IF i = "required" THEN <<"toggle", "toggle">> ELSE <<"toggle">>
        ask == IF route = "early" THEN <<"earlyMerge", "ask">> ELSE <<"ask">>
        path == <<"send", i, "confirm", p>> \o compare \o <<"fix", "review">> \o ask
                \o <<"runTests", "compare", "repair", "rerun", "read", d>>
        goal == [Initial EXCEPT !.step = "reflection", !.initialIntent = i,
                                !.prediction = p, !.earlyMerge = route, !.decision = d]
    IN Reaches(Initial, path, goal)

\* Each answer and prediction permits both routes and both final decisions without a reset.
CanFinish ==
    state = Initial =>
        \A i \in {"required", "unspecified"}, p \in {"pass", "violation"},
           route \in {"early", "direct"}, d \in {"merge", "hold"} :
            Complete(i, p, route, d)
=============================================================================
