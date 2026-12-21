import { advance, initialState, type Action, type State } from "./review.ts";

export const progressKey = "learn-pdd-kit:login-review";

export type Progress = {
  state: State;
  actions: Action[];
  // Keep earlier decisions read-only without crediting the new Rust proof sequence.
  legacyCompleted?: boolean;
  // An unfinished earlier review resumed at the last shared checkpoint.
  legacyRewound?: boolean;
  // Keep the exact last read, including invalid data. Undefined means we could not read it.
  raw: string | null | undefined;
  status: "ready" | "invalid" | "unavailable" | "unsaved" | "conflict" | "resetFailed";
};

type GetStorage = () => Pick<Storage, "getItem" | "setItem">;
const browserStorage = () => window.localStorage;

function thirdToggle(actions: Action[], action: Action) {
  return action === "toggle" && actions.at(-1) === "toggle" && actions.at(-2) === "toggle";
}

type Restored = Pick<Progress, "state" | "actions" | "legacyCompleted" | "legacyRewound">;

// Versions 1–3 entered review immediately after fixing the model. Validate
// their entire suffix before rewinding an unfinished attempt or showing a decision.
function restoreLegacy(
  state: Extract<State, { step: "records" }>,
  actions: Action[],
  version: number,
  suffix: unknown[],
): Restored | null {
  const earlyMerge = suffix[1] === "earlyMerge";
  const route: Action[] = ["review"];
  if (earlyMerge) route.push("earlyMerge");
  route.push("ask");
  if (version >= 2) route.push("runTests");
  if (version === 3) route.push("compare", "repair", "rerun");
  route.push("read");

  if (suffix.slice(0, route.length).some((input, i) => input !== route[i])) return null;
  if (suffix.length <= route.length) return { state, actions, legacyRewound: true };
  const decision = suffix[route.length];
  if (suffix.length !== route.length + 1 || (decision !== "merge" && decision !== "hold")) return null;
  const { initialIntent, scope, prediction } = state;
  return {
    state: { step: "reflection", initialIntent, scope, prediction, earlyMerge, decision },
    actions: [...actions, ...route, decision],
    legacyCompleted: true,
  };
}

// The longest path compares twice, tries to merge early and then makes a final decision.
function decode(raw: string): Restored | null {
  if (raw.length > 1024) return null;
  const record = JSON.parse(raw);
  const version = record?.version;
  const limit = version === 1 ? 12 : version === 2 ? 13 : version === 3 || version === 4 ? 16 : 0;
  if (!limit || Object.keys(record).length !== 3 ||
      typeof record.revision !== "string" || !/^[a-f0-9]{32}$/.test(record.revision) ||
      !Array.isArray(record.actions) || record.actions.length > limit) return null;

  let state = initialState;
  const actions: Action[] = [];
  for (const input of record.actions) {
    if (typeof input !== "string" || input === "restart" || input === "reconsider") return null;
    if (version < 4 && state.step === "records" && state.mode === "fixed") {
      return restoreLegacy(state, actions, version, record.actions.slice(actions.length));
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
    const raw = JSON.stringify({ version: 4, revision, actions });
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
