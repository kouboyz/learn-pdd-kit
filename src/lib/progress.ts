import { advance, initialState, type Action, type State } from "./review.ts";

export const progressKey = "learn-pdd-kit:login-review";

export type Progress = {
  state: State;
  actions: Action[];
  // Earlier completions have a decision but no comparison of model and implementation.
  legacyCompleted?: boolean;
  // Keep the exact last read, including invalid data. Undefined means we could not read it.
  raw: string | null | undefined;
  status: "ready" | "invalid" | "unavailable" | "unsaved" | "conflict" | "resetFailed";
};

type GetStorage = () => Pick<Storage, "getItem" | "setItem">;
const browserStorage = () => window.localStorage;

function thirdToggle(actions: Action[], action: Action) {
  return action === "toggle" && actions.at(-1) === "toggle" && actions.at(-2) === "toggle";
}

// The longest path compares twice, tries to merge early and then makes a final decision.
function decode(raw: string): Pick<Progress, "state" | "actions" | "legacyCompleted"> | null {
  if (raw.length > 1024) return null;
  const record = JSON.parse(raw);
  const version = record?.version;
  const limit = version === 1 ? 12 : version === 2 ? 13 : version === 3 ? 16 : 0;
  if (!limit || Object.keys(record).length !== 3 ||
      typeof record.revision !== "string" || !/^[a-f0-9]{32}$/.test(record.revision) ||
      !Array.isArray(record.actions) || record.actions.length > limit) return null;

  if (version === 1) {
    // Version 1 opened the simulated results on ask. Only migrate the in-memory copy.
    if (record.actions.includes("runTests")) return null;
    const ask = record.actions.indexOf("ask");
    if (ask !== -1) record.actions.splice(ask + 1, 0, "runTests");
  }

  let state = initialState;
  const actions: Action[] = [];
  for (const input of record.actions) {
    if (typeof input !== "string" || input === "restart" || input === "reconsider") return null;
    if (version < 3 && state.step === "tests") {
      // Versions 1 and 2 went straight to the decision. Resume an unfinished
      // attempt at the comparison, or keep a completed review as it was.
      if (input !== "read") return null;
      const remaining = record.actions.length - actions.length;
      if (remaining === 1) return { state, actions };
      const decision = record.actions.at(-1);
      if (remaining !== 2 || (decision !== "merge" && decision !== "hold")) return null;
      return {
        state: { ...state, step: "reflection", decision },
        actions: [...actions, "read", decision],
        legacyCompleted: true,
      };
    }
    // advance rejects both unknown strings and actions unavailable at this stage.
    const action = input as Action;
    const next = advance(state, action);
    if (next === state || thirdToggle(actions, action)) return null;
    state = next;
    actions.push(action);
  }
  return { state, actions };
}

export function readProgress(getStorage: GetStorage = browserStorage): Progress {
  let raw: string | null;
  try {
    raw = getStorage().getItem(progressKey);
  } catch {
    return { state: initialState, actions: [], raw: undefined, status: "unavailable" };
  }
  if (raw === null) return { state: initialState, actions: [], raw, status: "ready" };

  try {
    const restored = decode(raw);
    if (restored) return { ...restored, raw, status: "ready" };
  } catch {
    // Invalid JSON must not restore even a valid prefix.
  }
  return { state: initialState, actions: [], raw, status: "invalid" };
}

function encode(actions: Action[], action: Action): Action[] {
  if (action === "restart") return [];
  if (action === "reconsider") return ["send"];
  // Collapse three flips to one. Two flips must still count as a comparison.
  return thirdToggle(actions, action) ? actions.slice(0, -1) : [...actions, action];
}

export async function updateProgress(
  current: Progress,
  action: Action,
  getStorage: GetStorage = browserStorage,
): Promise<Progress> {
  if (current.status === "conflict") return current;
  if (current.state.step === "reflection" && action !== "restart") return current;
  const state = action === "restart" ? initialState : advance(current.state, action);
  if (state === current.state) return current;

  const actions = encode(current.actions, action);
  if (current.raw === undefined) return { ...current, state, actions };

  function save(): Progress {
    const storage = getStorage();
    if (storage.getItem(progressKey) !== current.raw) return { ...current, status: "conflict" };
    // A new revision distinguishes a restart followed by the very same answers in a different tab.
    const revision = Array.from(crypto.getRandomValues(new Uint8Array(16)),
      (byte) => byte.toString(16).padStart(2, "0")).join("");
    const raw = JSON.stringify({ version: 3, revision, actions });
    storage.setItem(progressKey, raw);
    return { state, actions, raw, status: "ready" };
  }

  try {
    // TRUSTED: Web Locks serializes cooperating writers. Without it only sequential changes are detected.
    const locks = typeof window === "undefined" ? undefined : window.navigator.locks;
    return locks ? await locks.request(progressKey, save) : save();
  } catch {
    if (action === "restart" || action === "reconsider") return { ...current, status: "resetFailed" };
    return { state, actions, raw: current.raw, status: "unsaved" };
  }
}
