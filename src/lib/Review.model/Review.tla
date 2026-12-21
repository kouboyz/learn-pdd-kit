-------- MODULE Review --------                                         \* synth: Model the reducer in src/lib/review.ts.
\* synth: A step represents one synchronous advance call from a single session.
\* synth: All Action values are inputs, regardless of which controls the UI exposes.
\* synth: A missing field in any State variant is encoded as "-" in a fixed record.
\* synth: Apply preserves ignored inputs as no-ops. Next enumerates only state changes.
\* synth: earlyMerge encodes true as "early" and false as "direct".
\* synth: Testing, comparison, repair and rerun reveal simulated results without executing the example code.
EXTENDS Sequences                                                       \* synth: Expose sequence operations for the visible records.
VARIABLE state                                                          \* src: export type State =
Initial == [step |-> "request",                                         \* src: export const initialState: State = { step: "request" };
            initialIntent |-> "-", scope |-> "-", prediction |-> "-",   \* synth: No session values yet.
            mode |-> "-", condition |-> "-",                            \* synth: No record selection yet.
            earlyMerge |-> "-", decision |-> "-"]                       \* synth: No review choices yet.
Actions ==                                                              \* src: export type Action =
  {"send", "required", "unspecified", "reconsider", "confirm",          \* src:   | "send" | Intent | "reconsider" | "confirm" | "addCase" | Prediction | "toggle" | "fix"
   "addCase", "pass", "violation", "toggle", "fix",                     \* src:   | "send" | Intent | "reconsider" | "confirm" | "addCase" | Prediction | "toggle" | "fix"
   "review", "earlyMerge", "ask", "runTests",                           \* src:   | "review" | "earlyMerge" | "ask" | "runTests" | "compare" | "repair" | "rerun"
   "compare", "repair", "rerun",                                        \* src:   | "review" | "earlyMerge" | "ask" | "runTests" | "compare" | "repair" | "rerun"
   "read", "merge", "hold", "restart"}                                  \* src:   | "read" | "merge" | "hold" | "restart";
VisibleRecords(s) ==                                                    \* src: export function visibleRecords(state: State): RecordKey[] {
  IF s.step # "records" THEN <<>>                                       \* src:   if (state.step !== "records") return [];
  ELSE IF s.mode = "first" THEN <<s.initialIntent>>                     \* src:   if (state.mode === "first") return [state.initialIntent];
  ELSE IF s.mode = "compare" THEN <<"unspecified", "required">>         \* src:   if (state.mode === "compare") return ["unspecified", "required"];
  ELSE <<"unspecified", "required", "fixed">>                           \* src:   return ["unspecified", "required", "fixed"];
CanFix(s) ==                                                            \* src: export function canFix(state: Records) {
  s.mode = "compare" /\ s.condition = "required"                        \* src:   return state.mode === "compare" && state.condition === "required";
Apply(s, a) ==                                                          \* src: export function advance(state: State, action: Action): State {
  IF s.step = "reflection" /\ a = "restart"                             \* src:   if (state.step === "reflection" && action === "restart") {
  THEN Initial                                                          \* src:     return initialState;
  ELSE IF a = "reconsider" /\ s.initialIntent # "-"                     \* src:   if (action === "reconsider" && "initialIntent" in state) {
  THEN [Initial EXCEPT !.step = "intent"]                               \* src:     return { step: "intent" };
  ELSE IF s.step = "request" /\ a = "send"                              \* src:   if (state.step === "request" && action === "send") {
  THEN [Initial EXCEPT !.step = "intent"]                               \* src:     return { step: "intent" };
  ELSE IF s.step = "intent" /\ a \in {"required", "unspecified"}        \* src:   if (state.step === "intent" && (action === "required" || action === "unspecified")) {
  THEN [Initial EXCEPT !.step = "spec", !.initialIntent = a]            \* src:     return { step: "spec", initialIntent: action };
  ELSE IF s.step = "spec" /\ a \in {"confirm", "addCase"}               \* src:   if (state.step === "spec" && (action === "confirm" || action === "addCase")) {
  THEN [s EXCEPT !.step = "predict",                                    \* src:     return { ...state, step: "predict", scope: action === "addCase" ? "case" : "basic" };
          !.scope = IF a = "addCase" THEN "case" ELSE "basic"]          \* src:     return { ...state, step: "predict", scope: action === "addCase" ? "case" : "basic" };
  ELSE IF s.step = "predict" /\ a \in {"pass", "violation"}             \* src:   if (state.step === "predict" && (action === "pass" || action === "violation")) {
  THEN [s EXCEPT                                                        \* src:       ...state,
          !.step = "records",                                           \* src:       step: "records",
          !.prediction = a,                                             \* src:       prediction: action,
          !.mode = "first",                                             \* src:       mode: "first",
          !.condition = s.initialIntent]                                \* src:       condition: state.initialIntent,
  ELSE IF s.step = "records"                                            \* src:   if (state.step === "records") {
  THEN IF a = "toggle" /\ s.mode # "fixed"                              \* src:     if (action === "toggle" && state.mode !== "fixed") {
       THEN LET condition == IF s.condition = "required"                \* src:       const condition = state.condition === "required" ? "unspecified" : "required";
                             THEN "unspecified" ELSE "required"         \* src:       const condition = state.condition === "required" ? "unspecified" : "required";
            IN [s EXCEPT !.mode = "compare", !.condition = condition]   \* src:       return { ...state, mode: "compare", condition };
       ELSE IF a = "fix" /\ CanFix(s)                                   \* src:     if (action === "fix" && canFix(state)) {
       THEN [s EXCEPT !.mode = "fixed"]                                 \* src:       return { ...state, mode: "fixed" };
       ELSE IF a = "review" /\ s.mode = "fixed"                         \* src:     if (action === "review" && state.mode === "fixed") {
       THEN [Initial EXCEPT !.step = "review",                          \* src:       return { step: "review", initialIntent: state.initialIntent, scope: state.scope, prediction: state.prediction };
               !.initialIntent = s.initialIntent,                       \* src:       return { step: "review", initialIntent: state.initialIntent, scope: state.scope, prediction: state.prediction };
               !.scope = s.scope,                                       \* src:       return { step: "review", initialIntent: state.initialIntent, scope: state.scope, prediction: state.prediction };
               !.prediction = s.prediction]                             \* src:       return { step: "review", initialIntent: state.initialIntent, scope: state.scope, prediction: state.prediction };
       ELSE s                                                           \* src:   return state;
  ELSE IF s.step = "review" /\ a = "earlyMerge"                         \* src:   if (state.step === "review" && action === "earlyMerge") {
  THEN [s EXCEPT !.step = "gap"]                                        \* src:     return { ...state, step: "gap" };
  ELSE IF s.step \in {"review", "gap"} /\ a = "ask"                     \* src:   if ((state.step === "review" || state.step === "gap") && action === "ask") {
  THEN [s EXCEPT !.step = "testCode",                                   \* src:     return { ...state, step: "testCode", earlyMerge: state.step === "gap" };
          !.earlyMerge = IF s.step = "gap" THEN "early" ELSE "direct"]  \* src:     return { ...state, step: "testCode", earlyMerge: state.step === "gap" };
  ELSE IF s.step = "testCode" /\ a = "runTests"                         \* src:   if (state.step === "testCode" && action === "runTests") {
  THEN [s EXCEPT !.step = "tests"]                                      \* src:     return { ...state, step: "tests" };
  ELSE IF s.step = "tests" /\ a = "compare"                             \* src:   if (state.step === "tests" && action === "compare") {
  THEN [s EXCEPT !.step = "mismatch"]                                   \* src:     return { ...state, step: "mismatch" };
  ELSE IF s.step = "mismatch" /\ a = "repair"                           \* src:   if (state.step === "mismatch" && action === "repair") {
  THEN [s EXCEPT !.step = "patch"]                                      \* src:     return { ...state, step: "patch" };
  ELSE IF s.step = "patch" /\ a = "rerun"                               \* src:   if (state.step === "patch" && action === "rerun") {
  THEN [s EXCEPT !.step = "rechecked"]                                  \* src:     return { ...state, step: "rechecked" };
  ELSE IF s.step = "rechecked" /\ a = "read"                            \* src:   if (state.step === "rechecked" && action === "read") {
  THEN [s EXCEPT !.step = "decide"]                                     \* src:     return { ...state, step: "decide" };
  ELSE IF s.step = "decide" /\ a \in {"merge", "hold"}                  \* src:   if (state.step === "decide" && (action === "merge" || action === "hold")) {
  THEN [s EXCEPT !.step = "reflection", !.decision = a]                 \* src:     return { ...state, step: "reflection", decision: action };
  ELSE s                                                                \* src:   return state;
Init == state = Initial                                                 \* synth: Start the session at the initial record.
Take(a) == state' = Apply(state, a) /\ state' # state                   \* synth: Commit one state-changing reducer call.
Next == \E a \in Actions : Take(a)                                      \* synth: Enumerate the input union.
===============================                                         \* synth: End of the reducer model.
