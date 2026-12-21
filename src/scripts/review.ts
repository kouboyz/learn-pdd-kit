import { confirmLocalRestart, confirmReconsider, confirmRestart, progressMessages } from "../data/progress";
import { progressKey, readProgress, updateProgress, type Progress } from "../lib/progress";
import { canFix, visibleRecords, type Action, type State } from "../lib/review";

const notice = document.getElementById("progress-status")!;
const practice = document.getElementById("command-practice")!;
const examples = practice.querySelectorAll<HTMLButtonElement>("[data-example]");
const commandInput = practice.querySelector("input")!;
const commandError = practice.querySelector<HTMLElement>('[role="alert"]')!;
const testPrompts = document.querySelectorAll<HTMLFormElement>("[data-test-prompt]");
let progress = readProgress();
let pending = false;

// Pane selection is local to the screen, separate from the saved exercise.
function selectPane(workspace: HTMLElement, view: string) {
  for (const tab of workspace.querySelectorAll<HTMLButtonElement>("[data-view]")) {
    tab.setAttribute("aria-pressed", String(tab.dataset.view === view));
  }
}

for (const tab of document.querySelectorAll<HTMLButtonElement>(".ide-switch button")) {
  tab.addEventListener("click", () => selectPane(tab.closest<HTMLElement>(".ide-workspace")!, tab.dataset.view!));
}

// The simulated prompt only invokes an existing, visible exercise button.
function availableCommands() {
  return [...document.querySelectorAll<HTMLButtonElement>("#records button[data-command]")]
    .filter((button) => !button.closest("[hidden]"));
}

for (const example of examples) {
  example.addEventListener("click", () => {
    commandInput.value = example.dataset.example!;
    commandError.hidden = true;
    commandInput.focus();
  });
}

practice.querySelector("form")!.addEventListener("submit", (event) => {
  event.preventDefault();
  const command = commandInput.value.trim().replace(/\s+/g, " ");
  const button = availableCommands().find((option) => option.dataset.command === command);
  commandError.hidden = !!button;
  button?.click();
});
commandInput.addEventListener("input", () => { commandError.hidden = true; });

for (const form of testPrompts) {
  const input = form.querySelector("input")!;
  const error = form.querySelector<HTMLElement>('[role="alert"]')!;
  const button = form.querySelector<HTMLButtonElement>("button[data-action]")!;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (pending || form.closest("[hidden]")) return;
    const matches = input.value.trim().replace(/\s+/g, " ") === input.defaultValue;
    error.hidden = matches;
    if (matches) perform(button.dataset.action as Action);
    else input.focus();
  });
  input.addEventListener("input", () => { error.hidden = true; });
  form.addEventListener("reset", () => { error.hidden = true; });
}

function show(attribute: string, ...values: string[]) {
  document.querySelectorAll<HTMLElement>(`main [data-${attribute}]`).forEach((part) => {
    const options = part.dataset[attribute]?.split(" ") ?? [];
    part.hidden = !values.some((value) => options.includes(value));
  });
}

function render(previous?: State) {
  const { state: next, status } = progress;
  notice.textContent = progress.legacyRewound && status === "ready"
    ? "演習がRust版に変わりました。選んだ条件とテスト範囲を引き継ぎ、モデル修正後の計画から再開します。"
    : progressMessages[status];
  document.getElementById("saved")!.hidden = status !== "ready" || next.step === "request";
  document.getElementById("autosave")!.hidden = status !== "ready";
  if (next === previous) {
    if (status === "conflict" || status === "resetFailed") notice.focus();
    return;
  }
  document.getElementById(previous?.step ?? "request")!.hidden = true;
  document.querySelectorAll("main details[open]").forEach((detail) => detail.removeAttribute("open"));
  show("intent", "initialIntent" in next ? next.initialIntent : "");
  show("scope", "scope" in next ? next.scope : "");
  show("report", progress.legacyCompleted ? "legacy" : "current");
  show("prediction", "prediction" in next ? next.prediction : "");
  show("decision", next.step === "reflection" ? next.decision : "");
  show("route", "earlyMerge" in next ? (next.earlyMerge ? "early" : "direct") : "");
  show("record", ...visibleRecords(next));
  const records = next.step === "records" ? next : null;
  show("run", records?.mode === "fixed" ? "fixed" : records?.condition ?? "");
  show("mode", records?.mode ?? "");
  show("current", records?.mode === "compare" ? records.condition : "");
  const fix = records && canFix(records);
  show("toggle", !records || fix || records.mode === "fixed" ? "" : records.condition === "required" ? "remove" : "add");
  document.querySelector<HTMLElement>("[data-fix]")!.hidden = !fix;

  const section = document.getElementById(next.step)!;
  const workspace = section.querySelector<HTMLElement>(".ide-workspace");
  if (workspace) selectPane(workspace, workspace.dataset.defaultView!);
  section.hidden = false;
  for (const form of testPrompts) form.reset();
  commandInput.value = "";
  commandError.hidden = true;
  const commands = availableCommands();
  for (const example of examples) {
    example.hidden = !commands.some((button) => button.dataset.command === example.dataset.example);
  }
  if (previous) {
    section.querySelector("h1")?.focus();
    window.scrollTo(0, 0);
  }
}

function display(result: Progress) {
  const previous = progress.state;
  progress = result;
  render(previous);
}

async function perform(action: Action) {
  if (action === "restart" || action === "reconsider") {
    const message = action === "restart" ? confirmRestart : confirmReconsider;
    if (!window.confirm(progress.status === "unavailable" ? confirmLocalRestart : message)) return;
  }
  pending = true;
  const previous = progress;
  const result = await updateProgress(previous, action);
  pending = false;
  if (previous === progress) display(result);
}

document.querySelectorAll<HTMLButtonElement>('main button[type="button"][data-action]').forEach((button) => {
  button.addEventListener("click", () => {
    if (pending || button.closest("[hidden]")) return;
    perform(button.dataset.action as Action);
  });
});

window.addEventListener("pageshow", (event) => {
  if (event.persisted) display(readProgress());
});
window.addEventListener("storage", (event) => {
  if (event.key !== progressKey && event.key !== null) return;
  if (progress.raw !== undefined && progress.raw !== readProgress().raw) {
    // Leave the learner's answers in view until they choose to reload.
    display({ ...progress, status: "conflict" });
  }
});
render();
