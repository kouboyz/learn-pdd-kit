import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { preview } from "astro";
import { chromium } from "playwright";
import { progressKey } from "../src/lib/progress.ts";
import { lessons, loginSource, originLabels } from "../src/data/lessons.ts";
import { answers, request } from "../src/data/exercise.ts";
import { checks, configFiles, predictionContext, predictions } from "../src/data/checks.ts";
import { pullRequest } from "../src/data/pullRequest.ts";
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
async function fitsViewport(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
}
async function openLoginIntro(page) {
  const saved = await value(page);
  assert.match(await page.locator("#start").innerText(), /始める/);
  await page.locator("#start").click();
  await page.waitForURL(home + "lessons/login/intro/");
  const overview = await page.locator("#introduction").innerText();
  assert.match(overview, /PDD\s+Kit/);
  assert.match(overview, /ログイン機能.*AI.*AIが書いたテストはグリーン.*意図どおり/s);
  assert.doesNotMatch(overview, /正しいパスワード|全員を拒否|Rust/);
  assert.equal(await page.getByRole("list", { name: "レビューの会話" }).count(), 0);
  assert.match(await page.locator("#start").innerText(), /レビューを引き受ける/);
  await fitsViewport(page);
  if (!saved) await capture(page, page.viewportSize().width + "-intro");
  await page.locator("#start").click();
  await page.waitForURL(home + "lessons/login/");
  await page.getByRole("list", { name: "レビューの会話" }).waitFor();
  const discussion = await page.getByRole("list", { name: "レビューの会話" }).innerText();
  assert.match(discussion, /sota.*テストをAIに任せた.*レビューお願い.*yui.*テスト.*パスワードが違えば.*拒否.*1件/s);
  assert.ok((await page.locator("main").innerText()).includes(pullRequest.tests));
  assert.match(await page.locator("#start").innerText(), /AIと検証を始める/);
  assert.match(await page.locator("main pre").innerText(), /pub fn login.*-> bool.*false/s);
  if (!saved) await capture(page, page.viewportSize().width + "-pr");
  assert.equal(await value(page), saved);
  await fitsViewport(page);
}
async function returnToCatalog(page) {
  await page.getByRole("banner").getByRole("link", { name: "Learn PDD Kit", exact: true }).click();
  await page.waitForURL(home);
}
async function screen(page, step) {
  await page.locator(`#${step}:visible`).waitFor();
  assert.equal(await page.locator("main section:visible").count(), 1);
  if (["review", "gap", "decide", "reflection"].includes(step)) {
    assert.equal(await page.locator(".ide-workspace:visible").count(), 0);
  }
  if (["review", "gap", "testCode", "tests", "mismatch", "patch", "rechecked", "decide"].includes(step)) {
    assert.match(await page.locator(`#${step}-progress`).innerText(), /演習 5\/6\s+PR判断/);
  }
  await fitsViewport(page);
}
async function checkPanes(page, step, active, actions) {
  const workspace = page.locator(`#${step} .ide-workspace`);
  assert.ok(await workspace.isVisible());
  const toolbar = await workspace.locator(".ide-toolbar").innerText();
  assert.ok(toolbar.includes(pullRequest.repository) && toolbar.includes(pullRequest.head), step);
  for (const pane of ["document", "chat"]) {
    assert.equal(await workspace.locator(`[data-pane="${pane}"]`).isVisible(), !active || pane === active, step);
    if (active) {
      const control = workspace.locator(`button[data-view="${pane}"]`);
      assert.ok(await control.isVisible());
      assert.equal(await control.getAttribute("aria-pressed"), String(pane === active), step);
    }
  }
  for (const action of actions) assert.ok(await button(page, action).isEnabled(), action);
}
async function checkWorkspace(page, step, ...actions) {
  const mobile = page.viewportSize().width === 390;
  const initial = ["request", "intent"].includes(step) ? "chat" : "document";
  await checkPanes(page, step, mobile ? initial : null, actions);
  if (!mobile || !actions.length) return;

  const saved = await value(page);
  const other = initial === "chat" ? "document" : "chat";
  await page.locator(`#${step} button[data-view="${other}"]`).click();
  await checkPanes(page, step, other, actions);
  assert.equal(await value(page), saved);
  await fitsViewport(page);
}
async function checkWorkspaceResume(page, step, action) {
  const saved = await value(page);
  await checkWorkspace(page, step, action);
  await page.reload();
  await screen(page, step);
  await checkWorkspace(page, step);
  assert.equal(await value(page), saved);
}
async function runProof(page, useEnter) {
  const step = "patch";
  const input = page.locator(`#${step} form input`);
  const command = "pdd-kit tool verus trust";
  assert.equal(await input.inputValue(), command);
  assert.equal(await button(page, "read").count(), 0);
  if (useEnter) {
    const saved = await value(page);
    await input.fill("cargo test --test matching");
    await input.press("Enter");
    await page.locator(`#${step}`).getByRole("alert").waitFor();
    assert.equal(await value(page), saved);
    await input.fill(command);
    await input.press("Enter");
  } else {
    await act(page, "rerun");
  }
}
async function checkComparison(page, step) {
  const panel = page.locator(`#${step}-document`);
  assert.match(await panel.innerText(), /Verus.*事前記録/s);
  assert.match(await panel.locator(".ide-terminal").innerText(), /pdd-kit tool verus trust/);
  const rows = await panel.locator("tbody tr").evaluateAll((items) =>
    items.map((row) => Array.from(row.cells, (cell) => cell.innerText.trim())),
  );
  const changed = step === "rechecked";
  assert.deepEqual(rows.find(([input]) => input === "不一致"), ["不一致", "拒否", "拒否", "なし"]);
  assert.deepEqual(rows.find(([input]) => input === "一致"),
    ["一致", "許可", changed ? "許可" : "拒否", changed ? "なし" : "あり"]);
}
async function checkGlossary(page, ...verdicts) {
  const glossary = page.locator("#records details").filter({ has: page.locator("summary", { hasText: "用語" }) });
  assert.equal(await glossary.getAttribute("open"), null);
  await glossary.locator("summary").click();
  const text = await glossary.innerText();
  assert.match(text, /ケース番号.*設定ファイル名.*回答/s);
  assert.match(text, /TLA\+/);
  assert.match(text, /\bTLC\b/);
  assert.deepEqual(new Set(text.match(/PASS|COUNTEREXAMPLE/g)), new Set(verdicts));
  await fitsViewport(page);
  await glossary.locator("summary").click();
}
async function reset(page, accept) {
  page.once("dialog", (dialog) => accept ? dialog.accept() : dialog.dismiss());
  await page.getByRole("button", { name: "最初からやり直す", exact: true }).click();
}
async function capture(page, name) {
  if (!process.env.PROGRESS_SCREENSHOTS) return;
  await page.screenshot({ path: process.env.PROGRESS_SCREENSHOTS + "/" + name + ".png", fullPage: true });
}

test("each available lesson opens a built page and planned lessons have no link", async (t) => {
  const page = await open(t);
  await page.goto(home);
  const cards = page.locator("#lessons .lesson-card");
  assert.equal(await cards.count(), lessons.length);
  for (const [i, lesson] of lessons.entries()) {
    const card = cards.nth(i);
    assert.equal(await card.getByRole("heading").innerText(), lesson.title);
    if (!lesson.path) {
      assert.equal(await card.evaluate((el) => el.matches("a") || Boolean(el.querySelector("a, button"))), false);
      assert.match(await card.innerText(), /企画中/);
      continue;
    }
    const url = home + lesson.path;
    if (lesson.icon === "review") assert.equal(url, home + "lessons/login/intro/");
    assert.equal(await card.evaluate((el) => el.href), url);
    const response = await page.request.get(url);
    assert.equal(response.status(), 200, url);
    assert.match(await response.text(), /<h1\b/, url);
  }
  assert.equal(await value(page), null);
});

test("the catalog distinguishes adapted and original topics and links to the login example", async (t) => {
  const page = await open(t);
  await page.goto(home);
  const source = page.getByRole("link", { name: "PDD Kit公式のログイン例" });
  assert.equal(await source.getAttribute("href"), "https://githubnext.com/projects/pdd-kit/#introducing-pdd-kit");
  const cards = page.locator(".lesson-card, .sample-grid a");
  const topics = [
    ["ログイン判定をレビューする", "公式例をアレンジ"],
    ["手元でPDD Kitを動かす", "公式例をアレンジ"],
    ["カード決済の二重計上を防ぐ", "独自の題材"],
    ["Rust と Verus", "公式例をアレンジ"],
    ["TypeScript と Lean", "公式例をアレンジ"],
  ];
  for (const width of [320, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await fitsViewport(page);
    assert.ok(await source.isVisible());
    for (const [title, label] of topics) {
      const card = cards.filter({ has: page.getByRole("heading", { name: title }) });
      assert.ok(await card.getByText(label, { exact: true }).isVisible(), `${title} at ${width}px`);
    }
  }
});

test("direct lesson links show the same badge and source even on a resumed review", async (t) => {
  const page = await open(t);
  const badge = page.getByText(originLabels[loginSource.origin], { exact: true });
  const source = page.getByRole("link", { name: loginSource.title, exact: true });
  for (const path of ["lessons/login/intro/", "lessons/login/", "hands-on/", "review/"]) {
    await page.goto(home + path);
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await fitsViewport(page);
      assert.ok(await badge.isVisible(), path);
      assert.ok(await source.isVisible(), path);
    }
    assert.equal(await source.getAttribute("href"), loginSource.url);
    assert.equal(await source.getAttribute("target"), "_blank");
  }
  await act(page, "send");
  await screen(page, "intent");
  await page.reload();
  await screen(page, "intent");
  assert.ok(await badge.isVisible());
  assert.ok(await source.isVisible());
});

const mobileWidths = [320, 360, 375, 390, 393, 402, 430];

test("catalog prose flows without inserted phrase boundaries", async (t) => {
  const page = await open(t);
  await page.goto(home);
  assert.equal(await page.locator("main wbr, .lead span, .lesson-card p span").count(), 0);
  assert.deepEqual(await page.locator(".lesson-card p").allTextContents(), lessons.map(({ description }) => description));
  for (const width of mobileWidths) {
    await page.setViewportSize({ width, height: 874 });
    await fitsViewport(page);
  }
});

test("the catalog links directly to the hands-on lesson without starting a review", async (t) => {
  const page = await open(t);
  await page.goto(home);
  for (const width of [320, 402]) {
    await page.setViewportSize({ width, height: 874 });
    await fitsViewport(page);
  }
  await page.locator('main a[href="/learn-pdd-kit/hands-on/"]').first().click();
  await page.waitForURL(home + "hands-on/");
  await page.locator("#agent:enabled").waitFor();
  await returnToCatalog(page);
  assert.equal(await value(page), null);
});

for (const [width, intent, prediction, route, decision] of [
  [1440, "required", "pass", "early", "hold"],
  [390, "unspecified", "violation", "direct", "merge"],
]) {
  test(`resume, finish, revisit without writing and restart at ${width}px`, async (t) => {
    const page = await open(t, width);
    await page.goto(home);
    assert.equal(await page.getByRole("list", { name: "レビューの会話" }).count(), 0);
    assert.doesNotMatch(await page.locator("main").innerText(), /pet-store/);
    await fitsViewport(page);
    await openLoginIntro(page);
    assert.equal(await value(page), null);
    const introduction = await page.locator("#introduction").innerText();
    assert.match(introduction, /AIエージェント.*仕様.*検証/s);
    assert.match(introduction, /ブラウザ/);
    assert.match(introduction, /全6ステップ/);
    assert.doesNotMatch(introduction, /続きはPC/);
    assert.match(await page.locator("#duration").innerText(), /ブラウザ.*約5分/);
    await page.locator("#start").click();
    await screen(page, "request");
    assert.match(await page.locator("#request-document").textContent(), /src\/lib\.rs.*pub fn login.*false/s);
    await capture(page, width + "-request");
    assert.equal(await page.locator("#request-document pre").textContent(), await page.locator("#intent-document pre").textContent());
    const draft = page.getByRole("textbox", { name: "依頼文" });
    assert.equal(await draft.getAttribute("aria-readonly"), "true");
    assert.equal((await draft.textContent()).trim(), request.prompt);
    await checkWorkspace(page, "request", "send");
    await act(page, "send");
    await screen(page, "intent");
    assert.ok((await page.locator("#intent-chat").textContent()).includes(request.prompt));
    const reply = await page.locator("#intent .ide-response").innerText();
    assert.match(reply, /スキル.*pdd-plan.*意図を確認.*PDD Kit.*作業手順.*パスワード/s);
    await checkWorkspace(page, "intent", "required", "unspecified");
    await act(page, intent);
    await screen(page, "spec");
    const plan = await page.locator("#spec").innerText();
    assert.match(plan, /plans\/login\.md/);
    for (const label of ["仮定", "モデル", "テスト", "src/lib.rs", "login", "Verus"]) assert.ok(plan.includes(label), label);
    assert.match(await button(page, "confirm").innerText(), /検証計画を承認/);
    await capture(page, width + "-plan");
    assert.ok((await page.locator("#spec-document [data-intent]:visible").textContent()).includes(answers[intent].meaning));
    await checkWorkspace(page, "spec", "confirm", "addCase");
    assert.ok((await page.locator("#spec-chat").innerText()).includes(answers[intent].label));
    const spec = [await page.locator("#spec").innerText(), plan].join("\n");
    assert.match(await page.locator("#spec .ide-response").innerText(), /スキル.*pdd-plan.*検証計画を作成.*承認/s);
    assert.equal(await page.locator("#spec .ide-response [data-action=confirm] ~ p").count(), 0);
    assert.doesNotMatch(spec, /照合とは/);
    const skill = page.locator("#spec details").filter({ has: page.locator("summary", { hasText: "pdd-plan" }) });
    assert.equal(await skill.getAttribute("open"), null);
    await skill.locator("summary").click();
    assert.match(await skill.innerText(), /エージェント.*手順書.*検証.*演習2.*質問.*演習3.*条件.*仮定.*実行していません/s);
    await skill.locator("summary").click();
    const extra = width === 1440;
    await act(page, extra ? "addCase" : "confirm");
    await screen(page, "predict");
    assert.match(await page.locator("#predict .ide-response").innerText(), extra ? /大文字を含む3例/ : /基本の2例/);
    assert.equal(await page.locator("#predict-document .ide-path code:visible").innerText(), configFiles[intent]);
    await checkWorkspace(page, "predict", "pass", "violation");
    assert.doesNotMatch(await page.locator("#predict").textContent(), /PASS|COUNTEREXAMPLE/);
    await act(page, prediction);
    await screen(page, "records");
    assert.equal(await page.locator("#records [data-prediction]:visible").innerText(), predictions[prediction]);
    await checkWorkspace(page, "records", "toggle");
    await page.reload();
    await screen(page, "records");
    const rows = page.locator("li[data-record]:visible");
    const records = page.locator("#records");
    assert.equal(await rows.count(), 1);
    assert.ok((await rows.innerText()).includes(checks[intent].label));
    assert.equal((await records.innerText()).includes("AllowMatch"), intent === "required");
    await checkGlossary(page, checks[intent].result);
    assert.equal(await button(page, "fix").count(), 0);
    assert.match(await records.innerText(), /ケース.*仕様と判定の組み合わせ/);
    const comparison = await records.locator(".ide-response").innerText();
    assert.match(comparison, intent === "required"
      ? /「正しければ許可」を外しても.*全員を拒否する判定.*条件違反.*ケース01.*比べる/s
      : /合格.*正しいパスワードでも入れません.*「正しければ許可」を計画に加え.*ケース02.*比べる/s);
    await checkWorkspace(page, "records", "toggle");
    await act(page, "toggle");
    if (intent === "required") {
      await page.locator("li [data-current=unspecified]:visible").waitFor();
      assert.match(await button(page, "toggle").innerText(), /02.*戻す/);
      await act(page, "toggle");
    }
    await button(page, "fix").waitFor();
    await checkWorkspace(page, "records", "toggle", "fix");
    const compared = await value(page);
    await page.goto(home + "lessons/login/");
    await page.locator("#start").filter({ hasText: "続きから" }).waitFor();
    assert.match(await page.locator("#saved-step").innerText(), /モデル検査/);
    await returnToCatalog(page);
    await page.locator("#start").filter({ hasText: "続きから" }).waitFor();
    assert.match(await page.locator("#saved-step").innerText(), /モデル検査/);
    await fitsViewport(page);
    await capture(page, width + "-resume");
    await reset(page, false);
    assert.equal(await value(page), compared);
    await page.locator("#start").click();
    await screen(page, "records");
    await checkWorkspace(page, "records");
    await button(page, "fix").waitFor();
    assert.equal(await rows.count(), 2);
    assert.equal(await rows.locator("[data-current=required]:visible").count(), 1);
    assert.match(await records.innerText(), /02の反例.*AllowMatch.*matches = TRUE.*allowed = FALSE/s);
    await checkGlossary(page, "PASS", "COUNTEREXAMPLE");
    await capture(page, width + "-compare");
    await act(page, "fix");
    await button(page, "compare").waitFor();
    assert.deepEqual(await rows.locator("strong").allTextContents(), Object.values(checks).map(({ label }) => label));
    assert.match(await records.innerText(), /DenyAll.*全員を拒否.*一致時だけ許可/s);
    await checkGlossary(page, "PASS", "COUNTEREXAMPLE");
    const updated = await page.locator("#records .ide-response").innerText();
    assert.match(updated, extra ? /更新した計画.*Mugi42.*3例/s : /更新した計画.*基本の2例/s);
    await capture(page, width + "-updated-plan");
    const fixedPlan = JSON.parse(await value(page));
    await act(page, "compare");
    await screen(page, "mismatch");
    await checkComparison(page, "mismatch");
    assert.equal(await button(page, "read").count(), 0);
    assert.equal(await button(page, "rerun").count(), 0);
    assert.match(await button(page, "repair").innerText(), /修正/);
    assert.match(await page.locator("#mismatch-document").innerText(), /事前記録.*login の証明に失敗.*src\/lib\.rs:14.*matches ==> allowed.*false/s);
    assert.match(await page.locator("#mismatch .ide-response").innerText(), /不一致の1件.*一致の例/s);
    await capture(page, width + "-mismatch");
    await checkWorkspaceResume(page, "mismatch", "repair");
    await checkComparison(page, "mismatch");
    await act(page, "repair");
    await screen(page, "patch");
    const patch = await page.locator("#patch-document").innerText();
    assert.match(patch, /pub fn login.*ensures.*!matches ==> !allowed.*matches ==> allowed.*−\s*false.*\+\s*matches/s);
    assert.match(await page.locator("#patch").innerText(), /src\/lib\.rs/);
    await capture(page, width + "-patch");
    await checkWorkspaceResume(page, "patch", "rerun");
    await runProof(page, route === "early");
    await screen(page, "rechecked");
    await checkComparison(page, "rechecked");
    const rerun = await value(page);
    assert.deepEqual(JSON.parse(rerun).actions, [...fixedPlan.actions, "compare", "repair", "rerun"]);
    assert.doesNotMatch(rerun, /cargo test|pdd-kit tool/);
    assert.equal(await button(page, "merge").count(), 0);
    assert.match(await page.locator("#rechecked-document").innerText(), /事前記録.*login の証明に成功.*verified login_decision::login/s);
    assert.equal((await page.locator("#rechecked .ide-response").innerText()).includes("照合ミス"), false);
    await capture(page, width + "-rechecked");
    await page.locator("#rechecked-document summary").click();
    assert.match(await page.locator("#rechecked-document").innerText(), /verified login_decision::login.*2 passed; 0 failed.*未完了/s);
    assert.equal(await value(page), rerun);
    await checkWorkspaceResume(page, "rechecked", "review");
    await checkComparison(page, "rechecked");
    await act(page, "review");
    await screen(page, "review");
    assert.match(await page.locator("#review").innerText(), /2件.*照合後の判定.*照合そのもの/s);
    await capture(page, width + "-proof-review");
    if (route === "early") {
      await act(page, "earlyMerge");
      await screen(page, "gap");
    }
    await act(page, "ask");
    await screen(page, "testCode");
    const requested = await value(page);
    const { version, actions } = JSON.parse(requested);
    assert.equal(version, 4);
    assert.equal(actions.at(-1), "ask");
    assert.equal(await button(page, "read").count(), 0);
    const code = await page.locator("#testCode-document").innerText();
    const title = page.locator("#testCode [data-view=document]:visible, #testCode-document .ide-panel-title:visible");
    assert.equal((await title.innerText()).trim(), "tests/matching.rs");
    assert.match(code, /assert!\(check\(SAVED, "mugi42"\)\).*assert!\(!check\(SAVED, "mugi43"\)\)/s);
    assert.equal(code.includes("Mugi42"), extra);
    const response = await page.locator("#testCode .ide-response").innerText();
    assert.match(response, /パスワードの照合結果は正しい/);
    assert.match(response, /シミュレーション/);
    await capture(page, width + "-test-code");
    await checkWorkspaceResume(page, "testCode", "runTests");
    if (route === "early") {
      const input = page.locator("#testCode form input");
      await input.fill("cargo test --test wrong-file");
      await act(page, "runTests");
      await page.locator("#testCode").getByRole("alert").waitFor();
      assert.equal(await value(page), requested);
      assert.equal(await button(page, "read").count(), 0);
      await input.fill("cargo test --test matching");
      await input.press("Enter");
    } else {
      await act(page, "runTests");
    }
    await screen(page, "tests");
    const tested = await value(page);
    assert.deepEqual(JSON.parse(tested).actions, [...actions, "runTests"]);
    assert.doesNotMatch(tested, /wrong-file|cargo test/);
    const terminal = await page.locator("#tests-document .ide-terminal").innerText();
    assert.match(terminal, /cargo test --test matching/);
    assert.match(await page.locator("#tests-document").innerText(), /シミュレーション/);
    assert.match(terminal, /合格\s*2件/);
    assert.match(terminal, extra ? /失敗\s*1件/ : /失敗\s*0件/);
    const cells = page.locator("#tests-document tbody tr:visible > *");
    assert.deepEqual(await cells.allTextContents(), [
      "mugi42", "true", "true（一致）", "mugi43", "false", "false（不一致）",
      ...(extra ? ["Mugi42", "false", "true（一致） 失敗"] : []),
    ]);
    assert.match(await page.locator("#tests .ide-response").innerText(), extra ? /Mugi42.*login.*true.*検証レポート/s : /2例.*試していません.*検証レポート/s);
    await capture(page, width + "-test-results");
    await page.locator("#tests-document summary").click();
    assert.equal(await page.locator("#tests-document pre:visible").innerText(), await page.locator("#testCode-document [data-scope]:not([hidden]) pre").textContent());
    assert.equal(await value(page), tested);
    await checkWorkspaceResume(page, "tests", "read");
    assert.equal(await page.locator("#tests-document .ide-terminal").innerText(), terminal);
    assert.equal(await button(page, "merge").count(), 0);
    await act(page, "read");
    await screen(page, "decide");
    const evidence = await page.locator("#decide").innerText();
    for (const label of ["モデル検査", "照合", "単体テスト", "自分の言葉"]) assert.ok(evidence.includes(label), label);
    assert.match(evidence, /未証明|証明していません|証明されていません/);
    assert.match(evidence, /形式証明.*src\/lib\.rs.*login.*単体テスト.*照合テスト.*シミュレーション/s);
    assert.ok(evidence.includes(reflection.plan[intent]));
    const badges = page.locator("#decide .evidence dt span:visible");
    assert.equal(await badges.count(), 4);
    assert.ok(await badges.evaluateAll((items) => items.every((item) => item.getClientRects().length === 1)));
    assert.match(evidence, extra ? /plans\/login\.md.*照合テスト3例/ : /plans\/login\.md.*照合テスト2例/);
    assert.match(evidence, extra ? /3例中1例が失敗/ : /基本の2例は合格/);
    await capture(page, width + "-report");
    for (const choice of ["merge", "hold"]) assert.ok(await button(page, choice).isEnabled());
    await act(page, decision);
    await screen(page, "reflection");
    const completed = await value(page);
    await page.goto(home);
    await page.locator("#start").filter({ hasText: "振り返る" }).waitFor();
    await fitsViewport(page);
    await capture(page, width + "-completed");
    await page.locator("#start").click();
    await screen(page, "reflection");
    const summary = page.locator("#reflection");
    const text = await summary.innerText();
    for (const label of ["検証レポート", "モデル検査", "照合テスト", "単体テスト", "仮定"]) {
      assert.ok(text.includes(label), label);
    }
    assert.match(text, /未証明|証明していません|証明されていません/);
    assert.match(text, /ブラウザ演習はここまで.*PC向けのハンズオン/s);
    for (const expected of [answers[intent].label, predictions[prediction], reflection[route], decisions[decision]]) {
      assert.ok(text.includes(expected), expected);
    }
    if (extra) {
      assert.match(text, /3例中1例が失敗.*再確認/s);
    } else {
      await summary.locator("summary").filter({ hasText: "大文字の例" }).click();
      assert.match(await summary.innerText(), /シミュレーション.*Mugi42/s);
    }
    await summary.locator("summary").filter({ hasText: "モデル検査" }).click();
    assert.match(await summary.innerText(), /PASS[\s\S]*COUNTEREXAMPLE[\s\S]*PASS/);
    const chosen = summary.getByRole("listitem").filter({ has: page.locator("[data-intent]:visible") });
    assert.match(await chosen.innerText(), /あなたが選んだ仕様/);
    assert.ok((await chosen.innerText()).includes(checks[intent].label));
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
    await openLoginIntro(page);
  });
}

test("the simulated terminal only accepts commands for available review actions", async (t) => {
  const page = await open(t);
  await page.goto(home + "review/");
  await act(page, "send", "required", "confirm", "pass");
  await screen(page, "records");
  const practice = page.locator("#records #command-practice");
  const input = practice.locator("input");
  const terminal = page.locator("#records [data-run]:visible");
  const command = (file) => `pdd-kit tool tla tlc --config ${file} Login.tla`;
  async function submit(command) {
    if (!(await input.isVisible())) await practice.locator("summary").click();
    await input.fill(command);
    await input.press("Enter");
  }

  const first = await value(page);
  assert.equal(await terminal.locator("code").first().textContent(), command("02-strong.cfg"));
  assert.match(await terminal.innerText(), /COUNTEREXAMPLE/);
  for (const invalid of ["echo do-not-save", command("03-fixed.cfg")]) {
    await submit(invalid);
    await practice.getByRole("alert").waitFor();
    assert.equal(await value(page), first);
    assert.equal(await button(page, "fix").count(), 0);
  }
  const example = practice.locator("[data-example]:visible");
  assert.equal(await example.count(), 1);
  await example.click();
  assert.equal(await input.inputValue(), command("01-weak.cfg"));
  assert.equal(await value(page), first);
  await practice.getByRole("button", { name: "記録を開く" }).click();
  await page.locator("li [data-current=unspecified]:visible").waitFor();
  assert.match(await terminal.innerText(), /01-weak\.cfg.*PASS/s);
  await submit(command("02-strong.cfg"));
  await button(page, "fix").waitFor();
  await submit(command("03-fixed.cfg"));
  await button(page, "compare").waitFor();
  assert.match(await terminal.innerText(), /03-fixed\.cfg.*PASS/s);
  assert.equal(await practice.isVisible(), false);
  const saved = await value(page);
  assert.doesNotMatch(saved, /do-not-save|pdd-kit|\.cfg/);
  assert.deepEqual(JSON.parse(saved).actions, ["send", "required", "confirm", "pass", "toggle", "toggle", "fix"]);
});

test("review prose uses the browser's wrapping without splitting the text into phrases", async (t) => {
  const page = await open(t);
  await page.goto(home + "review/");
  await screen(page, "request");
  assert.equal(await page.locator("main wbr, main .break-keep").count(), 0);
  assert.equal(await page.locator(".ide-prompt *, .ide-response p span.inline-block").count(), 0);
  assert.equal(await page.locator(".ide-prompt").evaluate((el) => getComputedStyle(el).wordBreak), "normal");
  assert.equal((await page.locator(".ide-prompt").textContent()).trim(), request.prompt);
  await act(page, "send", "required", "confirm");
  await screen(page, "predict");
  const context = page.getByText(predictionContext, { exact: true });
  assert.equal(await context.locator("*").count(), 0);
  assert.equal(await context.innerText(), predictionContext);
});

for (const scopeAction of ["confirm", "addCase"]) {
  test(`the ${scopeAction} review fits narrow screens through comparison, decision and reflection`, async (t) => {
    const page = await open(t);
    await page.goto(home + "review/");
    for (const [step, action, state] of [
      ["request", "send"], ["intent", "required"], ["spec", scopeAction], ["predict", "pass"],
      ["records", "toggle", "[data-toggle=remove]"], ["records", "toggle", "[data-toggle=add]"],
      ["records", "fix", "[data-fix]"], ["records", "compare", "[data-run=fixed]"],
      ["mismatch", "repair"], ["patch", "rerun"], ["rechecked", "review"],
      ["review", "ask"], ["testCode", "runTests"], ["tests", "read"], ["decide", "hold"], ["reflection", null],
    ]) {
      await screen(page, step);
      if (state) await page.locator(`#records ${state}`).waitFor();
      if (step === "reflection") await page.locator("#reflection summary").filter({ hasText: "モデル検査" }).click();
      for (const width of mobileWidths) {
        await page.setViewportSize({ width, height: 874 });
        await fitsViewport(page);
        if (["testCode", "tests", "mismatch", "patch", "rechecked"].includes(step)) {
          const content = page.locator(`#${step} :is(pre, input, table):visible`);
          assert.ok(await content.count() > 0);
          assert.ok(await content.evaluateAll((items) => items.every((el) => el.scrollWidth <= el.clientWidth + 1)),
            `${step} is clipped at ${width}px`);
        }
        if (step === "spec" || step === "review") {
          const selector = step === "spec" ? "#spec .ide-markdown p:visible" : "#review dd p:first-child";
          const rows = page.locator(selector);
          assert.ok(await rows.count() > 0);
          const wrappedItems = await rows.evaluateAll((items) =>
            items.filter((item) => item.clientHeight > parseFloat(getComputedStyle(item).lineHeight) * 1.5)
              .map((item) => item.textContent.trim()),
          );
          assert.deepEqual(wrappedItems, [], `Short ${step} items wrapped at ${width}px`);
        }
      }
      if (action) await act(page, action);
    }
  });
}

for (const version of [1, 2, 3]) {
  const asked = ["send", "unspecified", "confirm", "pass", "toggle", "fix", "review", "earlyMerge", "ask"];
  const tested = version === 1 ? asked : version === 2 ? [...asked, "runTests"] : [...asked, "runTests", "compare", "repair", "rerun"];
  async function resumeLegacy(page, actions) {
    const old = JSON.stringify({ version, revision: "a".repeat(32), actions });
    await page.goto(home);
    await page.evaluate(([key, raw]) => localStorage.setItem(key, raw), [progressKey, old]);
    await page.reload();
    await page.locator("#start").filter({ hasText: /続きから|振り返る/ }).click();
    await page.waitForURL(home + "review/");
    return old;
  }
  test(`an unfinished v${version} review requires comparison before a new decision`, async (t) => {
    const page = await open(t);
    for (const actions of [tested, [...tested, "read"]]) {
      const old = await resumeLegacy(page, actions);
      await screen(page, "records");
      await checkWorkspace(page, "records", "compare");
      assert.match(await page.locator("#progress-status").innerText(), /Rust版.*モデル修正後/);
      assert.equal(await value(page), old);
      assert.equal(await button(page, "read").count(), 0);
      await act(page, "compare");
      await screen(page, "mismatch");
      const updated = JSON.parse(await value(page));
      assert.equal(updated.version, 4);
      assert.deepEqual(updated.actions, [...asked.slice(0, 6), "compare"]);
    }
  });
  test(`a completed v${version} review preserves the decision without claiming a repair`, async (t) => {
    const page = await open(t);
    const decision = version === 1 ? "merge" : "hold";
    for (const choice of ["confirm", "addCase"]) {
      const actions = tested.map((action) => action === "confirm" ? choice : action);
      const old = await resumeLegacy(page, [...actions, "read", decision]);
      await screen(page, "reflection");
      const report = await page.locator("#reflection").innerText();
      assert.ok(report.includes(decisions[decision]));
      assert.match(report, /旧版で完了/);
      assert.match(report, choice === "addCase" ? /3例中1例が失敗/ : /基本の2例は合格/);
      assert.doesNotMatch(report, /形式証明に成功|Verusの記録/);
      assert.doesNotMatch(await page.locator("#reflection .evidence").innerText(), /単体テスト|Cargoの記録|plans\/login\.md/);
      assert.equal(await value(page), old);
    }
    await reset(page, true);
    await screen(page, "request");
    const resetRecord = JSON.parse(await value(page));
    assert.equal(resetRecord.version, 4);
    assert.deepEqual(resetRecord.actions, []);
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
  assert.ok(await page.locator("#progress-status").innerText());
  await openLoginIntro(page);
  assert.ok(await page.locator("#progress-status").innerText());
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
  await act(page, "send", "unspecified", "confirm", "pass", "toggle", "fix", "compare", "repair", "rerun",
    "review", "ask", "runTests", "read", "merge");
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
  await page.locator("li [data-current=unspecified]:visible").waitFor();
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
  await act(page, "send", "unspecified", "confirm", "pass", "toggle", "fix", "compare", "repair", "rerun",
    "review", "ask", "runTests", "read", "hold");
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

test("a successful proof does not hide a failed matching assumption after a merge on mobile", async (t) => {
  const page = await open(t);
  await page.goto(home + "review/");
  await act(page, "send", "unspecified", "addCase", "pass", "toggle", "fix", "compare", "repair", "rerun", "review", "ask");
  await screen(page, "testCode");
  const code = await page.locator("#testCode-document pre:visible").innerText();
  assert.match(code, /assert!\(!check\(SAVED, "Mugi42"\)\)/s);
  await act(page, "runTests");
  await screen(page, "tests");
  await capture(page, "390-extra");
  assert.match(await page.locator("#tests").innerText(), /Mugi42.*login.*true/s);
  await act(page, "read");
  await screen(page, "decide");
  await capture(page, "390-report-extra");
  await act(page, "merge");
  await screen(page, "reflection");
  const saved = await value(page);
  await page.reload();
  await screen(page, "reflection");
  const summary = page.locator("#reflection");
  assert.match(await summary.innerText(), /マージする.*3例中1例が失敗.*マージの保留/s);
  await summary.locator("summary").filter({ hasText: "コメント例" }).click();
  const comment = await summary.locator("blockquote:visible").innerText();
  assert.match(comment, /Mugi42.*保留/);
  assert.doesNotMatch(comment, /マージします/);
  assert.equal(await value(page), saved);
});
