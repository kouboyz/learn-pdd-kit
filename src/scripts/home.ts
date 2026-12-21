import { guidance, stages } from "../data/guidance";
import { confirmRestart, progressMessages } from "../data/progress";
import { progressKey, readProgress, updateProgress } from "../lib/progress";

const start = document.querySelector<HTMLAnchorElement>("#start")!;
const label = document.getElementById("start-label")!;
const initialLabel = label.textContent;
const initialUrl = start.href;
const reviewUrl = start.dataset.reviewUrl ?? initialUrl;
const restart = document.querySelector<HTMLButtonElement>("#restart")!;
const notice = document.getElementById("progress-status")!;
let progress = readProgress();

function render() {
  const step = progress.state.step;
  const started = step !== "request";
  const complete = step === "reflection";
  const stage = guidance[step].stage;
  // New visitors start with the lesson overview. Saved reviews open at the saved step.
  start.href = started ? reviewUrl : initialUrl;
  const intro = document.getElementById("introduction");
  if (intro) intro.hidden = started;
  document.getElementById("duration")!.hidden = started;
  document.getElementById("saved-progress")!.hidden = !started;
  document.getElementById("saved-step")!.textContent = complete
    ? "演習を完了しました"
    : `演習 ${stages.indexOf(stage) + 1}/${stages.length}　${stage}`;
  label.textContent = complete ? "演習を振り返る" : started ? "続きから再開する" : initialLabel;
  restart.hidden = !started;
  notice.textContent = progressMessages[progress.status];
}

restart.addEventListener("click", async () => {
  if (!window.confirm(confirmRestart)) return;
  restart.disabled = true;
  const result = await updateProgress(progress, "restart");
  restart.disabled = false;
  if (result.status === "ready") {
    window.location.assign(reviewUrl);
  } else {
    notice.textContent = progressMessages[result.status];
  }
});

function refresh() {
  progress = readProgress();
  render();
}

window.addEventListener("pageshow", (event) => {
  if (event.persisted) refresh();
});
window.addEventListener("storage", (event) => {
  if (event.key === progressKey || event.key === null) refresh();
});
render();
