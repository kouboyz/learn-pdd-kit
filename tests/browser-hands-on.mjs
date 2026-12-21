// Run after npm run build with npm run test:browser.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { preview } from "astro";
import { chromium } from "playwright";
import { version } from "../src/data/pddKit.ts";

let server, browser;
before(async () => {
  server = await preview({ server: { host: "127.0.0.1", port: 0 }, logLevel: "silent" });
  browser = await chromium.launch();
});
after(async () => {
  await Promise.all([browser?.close(), server?.stop()]);
});

async function openLesson(width, permissions) {
  const page = await browser.newPage({
    viewport: { width, height: 844 }, isMobile: width < 640, hasTouch: width < 640, permissions,
  });
  page.setDefaultTimeout(5000);
  await page.goto(`http://127.0.0.1:${server.port}/learn-pdd-kit/hands-on/`);
  await page.locator("#agent:enabled").waitFor();
  return page;
}

test("switching CLI updates the setup, sign-in instructions and copy target together", async () => {
  const page = await openLesson(1440, ["clipboard-read", "clipboard-write"]);
  assert.match(await page.locator(".lesson").innerText(), /空の専用フォルダー/);
  assert.match(await page.locator(".tools").innerText(), /Copilot Free.*無料枠.*未確認.*AIを使わず/);
  await page.getByRole("link", { name: /手順1の動作確認/ }).click();
  await page.locator("#model-setup").waitFor();
  for (const id of ["copilot", "codex", "claude", "copilot"]) {
    await page.selectOption("#agent", id);
    const visible = page.locator("[data-for]:visible");
    assert.deepEqual(await visible.evaluateAll((els) => els.map((el) => el.dataset.for)), [id, id, id]);
    assert.ok((await page.locator(".steps:visible").innerText()).includes(`pdd-kit setup --agents ${id}`));
    const run = page.locator("section > [data-for]:visible");
    assert.equal(await run.locator("p > code").first().textContent(), id);

    const labels = await page.getByRole("button").evaluateAll((els) => els.map((el) => el.ariaLabel));
    assert.ok(labels.every((name) => name?.endsWith("をコピー")));
    assert.equal(new Set(labels).size, labels.length);
    assert.equal(labels.filter((name) => name.includes(".cfg")).length, 0);
    await run.getByRole("button", { name: /依頼文をコピー/ }).click();
    await page.getByText("コピーしました", { exact: true }).waitFor();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(copied, await run.locator(".message code").textContent());
  }
  await page.selectOption("#agent", "manual");
  assert.ok((await page.locator(".steps:visible").innerText()).includes(`--version ${version} --minimal`));
  assert.doesNotMatch(await page.locator(".install").innerText(), /--agents/);
  assert.equal(await page.locator("#model-setup").isVisible(), true);
  const commands = page.getByRole("button", { name: /\.cfg/ });
  assert.equal(await commands.count(), 3);
  await commands.nth(1).click();
  await page.getByText("コピーしました", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "pdd-kit tool tla tlc --config 02-strong.cfg Login.tla");
});

test("mobile handoff copies only the lesson URL and the PR request stops at planning", async () => {
  const page = await openLesson(390, ["clipboard-read", "clipboard-write"]);
  const lesson = page.url();
  await page.goto(lesson + "?from=phone#own-pr");
  await page.getByRole("button", { name: /URLをコピー/ }).tap();
  await page.getByText("コピーしました", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), lesson);
  const request = page.locator("#own-pr");
  await request.getByRole("button", { name: /依頼文をコピー/ }).tap();
  await request.getByText("コピーしました", { exact: true }).waitFor();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(copied, await request.locator(".message code").textContent());
  assert.doesNotMatch(copied, /[\r\n\u200b\u00ad]/);
  assert.match(copied, /このPR.*守るべき条件.*仮定する処理.*仕様が不足.*質問.*検証計画を作成するところまで/s);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
});

test("the PR request flows as a single paragraph at phone and desktop widths", async () => {
  const page = await openLesson(402, []);
  const code = page.locator("#own-pr .message code");
  assert.equal(await code.locator("*").count(), 0);
  assert.equal(await code.evaluate((el) => getComputedStyle(el).wordBreak), "normal");
  const text = await code.textContent();
  for (const width of [320, 360, 375, 390, 393, 402, 430, 1440]) {
    await page.setViewportSize({ width, height: 874 });
    assert.equal(await code.innerText(), text);
    assert.ok(await code.evaluate(({ parentElement }) => parentElement.scrollWidth <= parentElement.clientWidth));
  }
});

test("denied clipboard access leaves one current selection and no stale feedback after switching", async () => {
  const page = await openLesson(390, []);
  await page.locator(".install summary").click();
  const feedback = page.locator('[role="status"]:not(:empty)');
  for (const index of [0, 1]) {
    const snippet = page.locator(".steps:visible [data-snippet]").nth(index);
    await snippet.getByRole("button").click();
    await snippet.getByText(/手動でコピー/).waitFor();
    assert.equal(await feedback.count(), 1);
    const selected = await page.evaluate(() => window.getSelection().toString());
    assert.equal(selected, await snippet.locator("code").textContent());
  }
  await page.selectOption("#agent", "codex");
  await page.selectOption("#agent", "copilot");
  assert.equal(await feedback.count(), 0);
});
