import { confirmLocalRestart, confirmReconsider, confirmRestart, progressMessages } from "../data/progress";
import { progressKey, readProgress, updateProgress, type Progress } from "../lib/progress";
import { canFix, visibleRecords, type Action, type State } from "../lib/review";

const notice = document.getElementById("progress-status")!;
let progress = readProgress();
let pending = false;

function show(attribute: string, ...values: string[]) {
  document.querySelectorAll<HTMLElement>(`main [data-${attribute}]`).forEach((part) => {
    const options = part.dataset[attribute]?.split(" ") ?? [];
    part.hidden = !values.some((value) => options.includes(value));
  });
}

function render(previous?: State) {
  const { state: next, status } = progress;
  notice.textContent = progressMessages[status];
  document.getElementById("saved")!.hidden = status !== "ready" || next.step === "request";
  document.getElementById("autosave")!.hidden = status !== "ready";
  if (next === previous) {
    if (status === "conflict" || status === "resetFailed") notice.focus();
    return;
  }
  document.getElementById(previous?.step ?? "request")!.hidden = true;
  document.querySelectorAll("main details[open]").forEach((detail) => detail.removeAttribute("open"));
  show("intent", "initialIntent" in next ? next.initialIntent : "");
  show("prediction", "prediction" in next ? next.prediction : "");
  show("decision", next.step === "reflection" ? next.decision : "");
  show("route", "earlyMerge" in next ? (next.earlyMerge ? "early" : "direct") : "");
  show("record", ...visibleRecords(next));
  const records = next.step === "records" ? next : null;
  show("mode", records?.mode ?? "");
  show("current", records?.mode === "compare" ? records.condition : "");
  const fix = records && canFix(records);
  show("toggle", !records || fix || records.mode === "fixed" ? "" : records.condition === "required" ? "remove" : "add");
  document.querySelector<HTMLElement>("[data-fix]")!.hidden = !fix;

  const section = document.getElementById(next.step)!;
  section.hidden = false;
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

document.querySelectorAll<HTMLButtonElement>("main button[data-action]").forEach((button) => {
  button.addEventListener("click", async () => {
    if (pending || button.closest("[hidden]")) return;
    const action = button.dataset.action as Action;
    if (action === "restart" || action === "reconsider") {
      const message = action === "restart" ? confirmRestart : confirmReconsider;
      if (!window.confirm(progress.status === "unavailable" ? confirmLocalRestart : message)) return;
    }
    pending = true;
    const previous = progress;
    const result = await updateProgress(previous, action);
    pending = false;
    if (previous === progress) display(result);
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
