---- MODULE Login ----
CONSTANT DenyAll
VARIABLES matches, allowed

Init ==
    /\ matches \in BOOLEAN
    /\ allowed = IF DenyAll THEN FALSE ELSE matches

Next == UNCHANGED <<matches, allowed>>

RejectMismatch == ~matches => ~allowed
AllowMatch == matches => allowed
====
