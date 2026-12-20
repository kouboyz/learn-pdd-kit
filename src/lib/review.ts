import type { answers } from "../data/exercise";
import type { checks, predictions } from "../data/checks";

type Intent = keyof typeof answers;
type Prediction = keyof typeof predictions;
type RecordKey = keyof typeof checks;

type Records = {
  step: "records";
  initialIntent: Intent;
  prediction: Prediction;
  mode: "first" | "compare" | "fixed";
  condition: Intent;
};

export type State =
  | { step: "request" }
  | { step: "intent" }
  | { step: "spec" | "predict"; initialIntent: Intent }
  | Records;

export type Action = "send" | Intent | "reconsider" | "confirm" | Prediction | "toggle" | "fix";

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
  if (action === "reconsider" && "initialIntent" in state) {
    return { step: "intent" };
  }
  if (state.step === "request" && action === "send") {
    return { step: "intent" };
  }
  if (state.step === "intent" && (action === "required" || action === "unspecified")) {
    return { step: "spec", initialIntent: action };
  }
  if (state.step === "spec" && action === "confirm") {
    return { ...state, step: "predict" };
  }
  if (state.step === "predict" && (action === "pass" || action === "violation")) {
    return {
      step: "records",
      initialIntent: state.initialIntent,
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
  }
  return state;
}
