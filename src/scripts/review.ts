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
  show("decision", next.step === "decision" ? next.decision : "");
  show("record", ...visibleRecords(next));
  if (next.step === "records") {
    show("mode", next.mode);
    show("prediction", next.prediction);
    show("current", next.mode === "compare" ? next.condition : "");
    const fix = canFix(next);
    show("toggle", fix ? "" : next.condition === "required" ? "remove" : "add");
    document.querySelector<HTMLElement>("[data-fix]")!.hidden = !fix;
  }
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
