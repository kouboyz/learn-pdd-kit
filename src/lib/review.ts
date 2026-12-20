import type { answers } from "../data/exercise";

type Intent = keyof typeof answers;
export type State =
  | { step: "request" }
  | { step: "intent" }
  | { step: "answer"; initialIntent: Intent };

export type Action = "send" | Intent;

export const initialState: State = { step: "request" };

export function advance(state: State, action: Action): State {
  if (state.step === "request" && action === "send") {
    return { step: "intent" };
  }
  if (state.step === "intent" && (action === "required" || action === "unspecified")) {
    return { step: "answer", initialIntent: action };
  }
  return state;
}
