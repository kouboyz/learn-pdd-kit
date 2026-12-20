import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { preview } from "astro";
import { chromium } from "playwright";
import { progressKey } from "../src/lib/progress.ts";
import { answers } from "../src/data/exercise.ts";
import { predictions } from "../src/data/checks.ts";
import { decisions } from "../src/data/mergeReview.ts";
import { reflection } from "../src/data/reflection.ts";

let server, browser, home;
before(async () => {
  server = await preview({ server: { host: "127.0.0.1", port: 0 }, logLevel: "silent" });
  home = `http://127.0.0.1:${server.port}/learn-pdd-kit/`;
  browser = await chromium.launch();
});
after(async () => {
  await Promise.all([browser?.close(), server?.stop()]);
});

async function open(t, width = 390) {
  const context = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 960 }, isMobile: width === 390, hasTouch: width === 390,
  });
  const errors = [];
  context.on("weberror", (event) => errors.push(event.error().message));
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, []);
  });
  const page = await context.newPage();
  context.setDefaultTimeout(5000);
  return page;
}

const value = (page) => page.evaluate((key) => localStorage.getItem(key), progressKey);
const button = (page, name) => page.locator(`[data-action="${name}"]:visible`);
async function act(page, ...actions) {
  for (const action of actions) await button(page, action).click();
}
async function screen(page, step) {
  await page.locator(`#${step}:visible`).waitFor();
  assert.equal(await page.locator("main section:visible").count(), 1);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}
async function reset(page, accept) {
  page.once("dialog", (dialog) => accept ? dialog.accept() : dialog.dismiss());
  await page.getByRole("button", { name: "最初からやり直す", exact: true }).click();
}
async function capture(page, name) {
  if (!process.env.PROGRESS_SCREENSHOTS) return;
  await page.screenshot({ path: process.env.PROGRESS_SCREENSHOTS + "/" + name + ".png", fullPage: true });
}

for (const [width, intent, prediction, route, decision] of [
  [1440, "required", "pass", "early", "hold"],
  [390, "unspecified", "violation", "direct", "merge"],
]) {
  test(`resume, finish, revisit without writing and restart at ${width}px`, async (t) => {
    const page = await open(t, width);
    await page.goto(home);
    assert.match(await page.locator("#start").innerText(), /検証を始める/);
    await page.locator("#start").click();
    await act(page, "send", intent, "confirm", prediction);
    await screen(page, "records");
    await page.reload();
    assert.equal(await button(page, "fix").count(), 0);
    await act(page, "toggle");
    if (intent === "required") {
      await page.locator("[data-current=unspecified]:visible").waitFor();
      await act(page, "toggle");
    }
    await button(page, "fix").waitFor();
    const compared = await value(page);
    await page.goto(home);
    await page.locator("#start").filter({ hasText: "続きから" }).waitFor();
    assert.match(await page.locator("main").innerText(), /モデル検査/);
    await capture(page, width + "-resume");
    await reset(page, false);
    assert.equal(await value(page), compared);
    await page.locator("#start").click();
    await screen(page, "records");
    await button(page, "fix").waitFor();
    assert.equal(await page.locator("li[data-record]:visible").count(), 2);
    assert.equal(await page.locator("[data-current=required]:visible").count(), 1);
    await capture(page, width + "-compare");
    await act(page, "fix", "review");
    if (route === "early") {
      await act(page, "earlyMerge");
      await screen(page, "gap");
    }
    await act(page, "ask");
    await screen(page, "tests");
    await page.reload();
    await screen(page, "tests");
    assert.equal(await button(page, "merge").count(), 0);
    await act(page, "read", decision);
    await screen(page, "reflection");
    const completed = await value(page);
    await page.goto(home);
    await page.locator("#start").filter({ hasText: "振り返る" }).waitFor();
    await capture(page, width + "-completed");
    await page.locator("#start").click();
    await screen(page, "reflection");
    const summary = page.locator("#reflection");
    const text = await summary.innerText();
    for (const expected of [answers[intent].label, predictions[prediction], reflection[route], decisions[decision]]) {
      assert.ok(text.includes(expected), expected);
    }
    await summary.locator("summary").filter({ hasText: "モデル検査" }).click();
    assert.match(await summary.innerText(), /PASS[\s\S]*COUNTEREXAMPLE[\s\S]*PASS/);
    await capture(page, width + "-reflection");
    await summary.locator("summary").filter({ hasText: "コメント例" }).click();
    await page.reload();
    await screen(page, "reflection");
    await reset(page, false);
    assert.equal(await value(page), completed);
    await reset(page, true);
    await screen(page, "request");
    await page.reload();
    await screen(page, "request");
    assert.deepEqual(JSON.parse(await value(page)).actions, []);
    await page.goto(home);
    assert.match(await page.locator("#start").innerText(), /検証を始める/);
  });
}

test("a malformed attempt cannot unlock a decision or overwrite other keys", async (t) => {
  const page = await open(t);
  await page.goto(home);
  await page.evaluate((key) => {
    localStorage.setItem("other", "untouched");
    localStorage.setItem(key, JSON.stringify({
      version: 1, revision: "a".repeat(32),
      actions: ["send", "required", "confirm", "pass", "toggle", "toggle", "fix", "review", "ask", "merge"],
    }));
  }, progressKey);
  await page.reload();
  assert.match(await page.locator("#start").innerText(), /検証を始める/);
  await page.locator("#start").click();
  await screen(page, "request");
  assert.ok(await page.locator("#progress-status").innerText());
  await act(page, "send");
  await screen(page, "intent");
  assert.deepEqual(JSON.parse(await value(page)).actions, ["send"]);
  assert.equal(await page.evaluate(() => localStorage.getItem("other")), "untouched");
});

test("storage access denied leaves the lesson playable", async (t) => {
  const page = await open(t);
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Denied", "SecurityError"); } });
  });
  await page.goto(home + "review/");
  await act(page, "send", "unspecified", "confirm", "pass", "toggle", "fix", "review", "ask", "read", "merge");
  await screen(page, "reflection");
  assert.match(await page.locator("#progress-status").innerText(), /保存/);
});

test("a failed save warns, a retry persists and a failed restart cannot discard the attempt", async (t) => {
  const page = await open(t);
  await page.goto(home + "review/");
  await act(page, "send", "required");
  await screen(page, "spec");
  const checkpoint = await value(page);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (...args) {
      if (window.full) throw new DOMException("Full", "QuotaExceededError");
      write.apply(this, args);
    };
    window.full = true;
  });
  await act(page, "confirm");
  await screen(page, "predict");
  assert.match(await page.locator("#progress-status").innerText(), /保存/);
  assert.equal(await value(page), checkpoint);
  await capture(page, "390-warning");
  await page.evaluate(() => { window.full = false; });
  await act(page, "pass");
  await screen(page, "records");
  assert.deepEqual(JSON.parse(await value(page)).actions, ["send", "required", "confirm", "pass"]);
  await page.goto(home);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException("Full", "QuotaExceededError"); };
  });
  await reset(page, true);
  await page.locator("#progress-status").filter({ hasText: /できません|失敗/ }).waitFor();
  assert.equal(page.url(), home);
  await page.locator("#start").click();
  await screen(page, "records");
});

test("a stale tab cannot save over a confirmed restart from home", async (t) => {
  const page = await open(t);
  await page.goto(home + "review/");
  await act(page, "send", "unspecified");
  await screen(page, "spec");
  const other = await page.context().newPage();
  await other.goto(home);
  await reset(other, true);
  await screen(other, "request");
  const empty = await value(other);
  assert.deepEqual(JSON.parse(empty).actions, []);
  await page.locator("#progress-status").filter({ hasText: /別の|ほかの|他の/ }).waitFor();
  assert.equal(await page.locator("#saved").isVisible(), false);
  await act(page, "confirm");
  assert.equal(await value(page), empty);
  await page.reload();
  await screen(page, "request");
});

test("choosing again needs confirmation and persists only the request", async (t) => {
  const page = await open(t);
  await page.goto(home + "review/");
  await act(page, "send", "required", "confirm", "violation", "toggle");
  await page.locator("[data-current=unspecified]:visible").waitFor();
  const before = await value(page);
  page.once("dialog", (dialog) => dialog.dismiss());
  await act(page, "reconsider");
  assert.equal(await value(page), before);
  page.once("dialog", (dialog) => dialog.accept());
  await act(page, "reconsider");
  await screen(page, "intent");
  await page.reload();
  await screen(page, "intent");
  assert.deepEqual(JSON.parse(await value(page)).actions, ["send"]);
});

test("a completed review stops claiming it is saved when a different tab starts over", async (t) => {
  const page = await open(t, 1440);
  await page.goto(home + "review/");
  await act(page, "send", "unspecified", "confirm", "pass", "toggle", "fix", "review", "ask", "read", "hold");
  await screen(page, "reflection");
  const other = await page.context().newPage();
  await other.goto(home);
  await reset(other, true);
  await screen(other, "request");
  await page.locator("#saved").waitFor({ state: "hidden" });
  assert.match(await page.locator("#progress-status").innerText(), /別のタブ/);
  await page.locator("#reflection summary").filter({ hasText: "モデル検査" }).click();
  assert.deepEqual(JSON.parse(await value(page)).actions, []);
  await page.reload();
  await screen(page, "request");
});
