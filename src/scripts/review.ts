import { advance, canFix, initialState, visibleRecords, type Action, type State } from "../lib/review";

let state = initialState;

function show(attribute: string, ...values: string[]) {
  document.querySelectorAll<HTMLElement>(`main [data-${attribute}]`).forEach((part) => {
    const options = part.dataset[attribute]?.split(" ") ?? [];
    part.hidden = !values.some((value) => options.includes(value));
  });
}

function render(next: State) {
  document.getElementById(state.step)!.hidden = true;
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
  section.querySelector("h1")?.focus();
  window.scrollTo(0, 0);
}

document.querySelectorAll<HTMLButtonElement>("main button[data-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const next = advance(state, button.dataset.action as Action);
    if (next === state) return;
    render(next);
    state = next;
  });
});
