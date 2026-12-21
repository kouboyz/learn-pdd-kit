import type { answers } from "../data/exercise";
import type { checks, predictions } from "../data/checks";

type Intent = keyof typeof answers;
type Prediction = keyof typeof predictions;
type RecordKey = keyof typeof checks;

type Plan = {
  initialIntent: Intent;
  scope: "basic" | "case";
};

type Session = Plan & {
  prediction: Prediction;
};

type Records = Session & {
  step: "records";
  mode: "first" | "compare" | "fixed";
  condition: Intent;
};

type Review = Session & { earlyMerge: boolean };

export type State =
  | { step: "request" }
  | { step: "intent" }
  | { step: "spec"; initialIntent: Intent }
  | (Plan & { step: "predict" })
  | Records
  | (Session & { step: "review" | "gap" })
  | (Review & { step: "testCode" | "tests" | "mismatch" | "patch" | "rechecked" | "decide" })
  | (Review & { step: "reflection"; decision: "merge" | "hold" });

export type Action =
  | "send" | Intent | "reconsider" | "confirm" | "addCase" | Prediction | "toggle" | "fix"
  | "review" | "earlyMerge" | "ask" | "runTests" | "compare" | "repair" | "rerun"
  | "read" | "merge" | "hold" | "restart";

export const initialState: State = { step: "request" };

export function visibleRecords(state: State): RecordKey[] {
  if (state.step !== "records") return [];
  if (state.mode === "first") return [state.initialIntent];
  if (state.mode === "compare") return ["unspecified", "required"];
  return ["unspecified", "required", "fixed"];
}

export function canFix(state: Records) {
  return state.mode === "compare" && state.condition === "required";
}

export function advance(state: State, action: Action): State {
  if (state.step === "reflection" && action === "restart") {
    return initialState;
  }
  if (action === "reconsider" && "initialIntent" in state) {
    return { step: "intent" };
  }
  if (state.step === "request" && action === "send") {
    return { step: "intent" };
  }
  if (state.step === "intent" && (action === "required" || action === "unspecified")) {
    return { step: "spec", initialIntent: action };
  }
  if (state.step === "spec" && (action === "confirm" || action === "addCase")) {
    return { ...state, step: "predict", scope: action === "addCase" ? "case" : "basic" };
  }
  if (state.step === "predict" && (action === "pass" || action === "violation")) {
    return {
      ...state,
      step: "records",
      prediction: action,
      mode: "first",
      condition: state.initialIntent,
    };
  }
  if (state.step === "records") {
    if (action === "toggle" && state.mode !== "fixed") {
      const condition = state.condition === "required" ? "unspecified" : "required";
      return { ...state, mode: "compare", condition };
    }
    if (action === "fix" && canFix(state)) {
      return { ...state, mode: "fixed" };
    }
    if (action === "review" && state.mode === "fixed") {
      return { step: "review", initialIntent: state.initialIntent, scope: state.scope, prediction: state.prediction };
    }
  }
  if (state.step === "review" && action === "earlyMerge") {
    return { ...state, step: "gap" };
  }
  if ((state.step === "review" || state.step === "gap") && action === "ask") {
    return { ...state, step: "testCode", earlyMerge: state.step === "gap" };
  }
  if (state.step === "testCode" && action === "runTests") {
    return { ...state, step: "tests" };
  }
  if (state.step === "tests" && action === "compare") {
    return { ...state, step: "mismatch" };
  }
  if (state.step === "mismatch" && action === "repair") {
    return { ...state, step: "patch" };
  }
  if (state.step === "patch" && action === "rerun") {
    return { ...state, step: "rechecked" };
  }
  if (state.step === "rechecked" && action === "read") {
    return { ...state, step: "decide" };
  }
  if (state.step === "decide" && (action === "merge" || action === "hold")) {
    return { ...state, step: "reflection", decision: action };
  }
  return state;
}
