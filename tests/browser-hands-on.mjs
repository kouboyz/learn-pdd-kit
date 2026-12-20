// Run after npm run build with npm run test:browser.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { preview } from "astro";
import { chromium } from "playwright";

let server, browser;
before(async () => {
  server = await preview({ server: { host: "127.0.0.1", port: 0 }, logLevel: "silent" });
  browser = await chromium.launch();
});
after(async () => {
  await Promise.all([browser?.close(), server?.stop()]);
});

async function openLesson(width, permissions) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, permissions });
  page.setDefaultTimeout(5000);
  await page.goto(`http://127.0.0.1:${server.port}/learn-pdd-kit/hands-on/`);
  await page.locator("#agent:enabled").waitFor();
  return page;
}

test("switching CLI updates the setup, sign-in instructions and copy target together", async () => {
  const page = await openLesson(1440, ["clipboard-read", "clipboard-write"]);
  assert.match(await page.locator(".lesson").innerText(), /空の専用フォルダー/);
  assert.match(await page.locator(".tools").innerText(), /Copilot Free.*無料枠.*未確認.*AIを使わず/);
  await page.getByText("AIを使わず、同じ検査を実行する").click();
  await page.getByRole("link", { name: /モデル検査の準備/ }).click();
  await page.locator("#model-setup").waitFor();
  for (const id of ["copilot", "codex", "claude", "copilot"]) {
    await page.selectOption("#agent", id);
    const visible = page.locator("[data-for]:visible");
    assert.deepEqual(await visible.evaluateAll((els) => els.map((el) => el.dataset.for)), [id, id, id]);
    assert.ok((await page.locator(".steps:visible").innerText()).includes(`pdd-kit setup --agents ${id}`));
    assert.equal(await page.locator("section [data-for]:visible > p > code").textContent(), id);

    const labels = await page.getByRole("button").evaluateAll((els) => els.map((el) => el.ariaLabel));
    assert.ok(labels.every((name) => name?.endsWith("をコピー")));
    assert.equal(new Set(labels).size, labels.length);
    assert.equal(labels.filter((name) => name.includes(".cfg")).length, 3);
    await page.getByRole("button", { name: /依頼文をコピー/ }).click();
    await page.getByText("コピーしました", { exact: true }).waitFor();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(copied, await page.locator(".message:visible code").textContent());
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
