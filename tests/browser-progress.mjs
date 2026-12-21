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
  assert.match(await page.locator("#start").innerText(), /始める/);
  await page.locator("#start").click();
  await page.waitForURL(home + "lessons/login/");
  await page.getByRole("list", { name: "レビューの会話" }).waitFor();
  assert.match(await page.locator('[aria-label="レビューの会話"] li').first().innerText(), /sota.*マージして！/s);
  assert.match(await page.locator("#start").innerText(), /ブラウザで演習を始める/);
  await fitsViewport(page);
}
async function returnToCatalog(page) {
  await page.getByRole("banner").getByRole("link", { name: "Learn PDD Kit", exact: true }).click();
  await page.waitForURL(home);
}
async function screen(page, step) {
  await page.locator(`#${step}:visible`).waitFor();
  assert.equal(await page.locator("main section:visible").count(), 1);
  if (["review", "gap", "tests", "decide", "reflection"].includes(step)) {
    assert.equal(await page.locator(".ide-workspace:visible").count(), 0);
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
  for (const path of ["lessons/login/", "hands-on/", "review/"]) {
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

test("catalog descriptions keep short Japanese phrases together on mobile", async (t) => {
  const page = await open(t);
  await page.goto(home);
  const descriptions = page.locator(".lead, .lesson-card p");
  for (const width of [320, 375, 390, 402, 430]) {
    await page.setViewportSize({ width, height: 874 });
    await fitsViewport(page);
    for (const phrase of ["AIエージェントと", "PRをマージして", "マージしてもいい？", "3つの設定"]) {
      const fitsLine = await descriptions.getByText(phrase).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect().height <= parseFloat(getComputedStyle(el).lineHeight);
      });
      assert.ok(fitsLine, `${phrase} wrapped at ${width}px`);
    }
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
    assert.match(await page.locator("#duration").innerText(), /模擬.*約5分/);
    await page.locator("#start").click();
    await screen(page, "request");
    const draft = page.getByRole("textbox", { name: "依頼文" });
    assert.equal(await draft.getAttribute("aria-readonly"), "true");
    assert.equal((await draft.textContent()).trim(), request.prompt.join(""));
    await checkWorkspace(page, "request", "send");
    await act(page, "send");
    await screen(page, "intent");
    assert.ok((await page.locator("#intent-chat").textContent()).includes(request.prompt.join("")));
    const reply = await page.locator("#intent .ide-response").innerText();
    assert.match(reply, /スキル.*pdd-plan.*意図を確認.*PDD Kit.*作業手順.*パスワード/s);
    await checkWorkspace(page, "intent", "required", "unspecified");
    await act(page, intent);
    await screen(page, "spec");
    const plan = await page.locator("#spec").innerText();
    assert.match(plan, /plans\/login\.md/);
    assert.ok((await page.locator("#spec-document [data-intent]:visible").textContent()).includes(answers[intent].meaning));
    await checkWorkspace(page, "spec", "confirm");
    assert.ok((await page.locator("#spec-chat").innerText()).includes(answers[intent].label));
    const spec = [await page.locator("#spec").innerText(), plan].join("\n");
    assert.match(await page.locator("#spec .ide-response").innerText(), /スキル.*pdd-plan.*検証計画を作成.*回答.*条件と仮定.*検査に進む/s);
    assert.equal(await page.locator("#spec .ide-response [data-action=confirm] ~ p").count(), 0);
    assert.doesNotMatch(spec, /照合とは/);
    const skill = page.locator("#spec details").filter({ has: page.locator("summary", { hasText: "pdd-plan" }) });
    assert.equal(await skill.getAttribute("open"), null);
    await skill.locator("summary").click();
    assert.match(await skill.innerText(), /エージェント.*手順書.*検証.*演習2.*質問.*演習3.*条件.*仮定.*実行していません/s);
    await skill.locator("summary").click();
    await act(page, "confirm");
    await screen(page, "predict");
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
      : /「正しければ許可」を加えると.*全員を拒否する判定.*条件違反.*ケース02.*比べる/s);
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
    await button(page, "review").waitFor();
    assert.deepEqual(await rows.locator("strong").allTextContents(), Object.values(checks).map(({ label }) => label));
    assert.match(await records.innerText(), /DenyAll.*全員を拒否.*一致時だけ許可/s);
    await checkGlossary(page, "PASS", "COUNTEREXAMPLE");
    await act(page, "review");
    await screen(page, "review");
    if (route === "early") {
      await act(page, "earlyMerge");
      await screen(page, "gap");
    }
    await act(page, "ask");
    await screen(page, "tests");
    await page.reload();
    await screen(page, "tests");
    assert.equal(await button(page, "merge").count(), 0);
    await act(page, "read");
    await screen(page, "decide");
    const evidence = await page.locator("#decide dd").allInnerTexts();
    assert.equal(evidence.length, 3);
    assert.match(evidence[0], /違えば拒否.*正しければ許可.*違反/);
    assert.match(evidence[1], /一致.*不一致.*2例/);
    assert.match(evidence[2], /モデル.*未確認/);
    assert.match(await page.locator("#decide").innerText(), /自分の言葉/);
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
    assert.match(text, /ブラウザ演習はここまで.*PC向けのハンズオン/s);
    for (const expected of [answers[intent].label, predictions[prediction], reflection[route], decisions[decision]]) {
      assert.ok(text.includes(expected), expected);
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
  await button(page, "review").waitFor();
  assert.match(await terminal.innerText(), /03-fixed\.cfg.*PASS/s);
  assert.equal(await practice.isVisible(), false);
  const saved = await value(page);
  assert.doesNotMatch(saved, /do-not-save|pdd-kit|\.cfg/);
  assert.deepEqual(JSON.parse(saved).actions, ["send", "required", "confirm", "pass", "toggle", "toggle", "fix"]);
});

// Measure rendered characters across text nodes, including repeated words and <wbr>.
async function expectIntactTerms(page, selector, terms) {
  const paragraphs = page.locator(selector);
  await paragraphs.first().waitFor();
  const rows = await paragraphs.evaluateAll((elements) => {
    const rows = [];
    const range = document.createRange();
    for (const element of elements) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let top;
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.parentElement.closest(".sr-only, [hidden]")) continue;
        for (let i = 0; i < node.length; i++) {
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rect = range.getBoundingClientRect();
          if (!rect.width) continue;
          if (top === undefined || Math.abs(rect.top - top) > 6) rows.push("");
          rows[rows.length - 1] += node.data[i];
          top = rect.top;
        }
      }
    }
    return rows;
  });
  for (const term of terms) {
    const expected = rows.join("").split(term).length - 1;
    assert.ok(expected > 0, `Missing ${term} in ${selector}`);
    const actual = rows.join("\n").split(term).length - 1;
    assert.equal(actual, expected, `${term} split at ${page.viewportSize().width}px: ${rows.join(" / ")}`);
  }
}

async function checkJapaneseWrapping(t, fallback) {
  const page = await open(t, 402);
  if (fallback) await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (...args) => args[1] !== "auto-phrase" && supports(...args);
  });
  await page.goto(home + "review/");
  if (fallback) await page.addStyleTag({ content: "main :is(p, dd, h1) { word-break: normal }" });
  const widths = [320, 360, 375, 390, 393, 402, 430];
  async function checkWidths(selector, terms) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 874 });
      await expectIntactTerms(page, selector, terms);
      await fitsViewport(page);
    }
  }
  const promptTerms = ["PDD Kit", "ログイン判定", "検証する", "ください。", "質問", "守るべき"];
  for (const [step, selector, action] of [
    ["request", ".ide-prompt", "send"],
    ["intent", ".ide-sent", "required"],
  ]) {
    await screen(page, step);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 874 });
      await expectIntactTerms(page, `#${step} ${selector}`, promptTerms);
      if (step === "intent") {
        await expectIntactTerms(page, "#intent .ide-response p", ["検証計画", "エージェント", "作業手順", "パスワード"]);
      }
      await fitsViewport(page);
    }
    await act(page, action);
  }
  await screen(page, "spec");
  for (const width of widths) {
    await page.setViewportSize({ width, height: 874 });
    await screen(page, "spec");
    const wrappedItems = await page.locator("#spec .ide-markdown p:visible").evaluateAll((items) =>
      items.filter((item) => item.clientHeight > parseFloat(getComputedStyle(item).lineHeight) * 1.5)
        .map((item) => item.textContent.trim()),
    );
    assert.deepEqual(wrappedItems, [], `Plan items wrapped at ${width}px`);
    await expectIntactTerms(page, "#spec .ide-skill", ["pdd-plan", "検証計画を作成"]);
    await expectIntactTerms(page, "#spec p:visible", ["ログイン", "パスワード", "条件と仮定"]);
  }
  await act(page, "confirm");
  await screen(page, "predict");
  for (const width of widths) {
    await page.setViewportSize({ width, height: 874 });
    for (const phrase of predictionContext) {
      const singleLine = await page.getByText(phrase, { exact: true }).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect().height <= parseFloat(getComputedStyle(el).lineHeight);
      });
      assert.ok(singleLine, `${phrase} wrapped at ${width}px`);
    }
  }
  await page.setViewportSize({ width: 402, height: 874 });
  await act(page, "pass");
  const allow = "正しければ許可";
  const reject = "違えば拒否";
  await checkWidths("#records p:visible", [allow, reject, "パスワード", "全員を拒否する判定", "条件違反ですか？"]);
  await act(page, "toggle");
  await page.locator("li [data-current=unspecified]:visible").waitFor();
  await checkWidths("#records p:visible", [allow, reject, "ケース01", "ケース02"]);
  await act(page, "toggle", "fix");
  await button(page, "review").waitFor();
  await checkWidths("#records p:visible", [allow, reject, checks.fixed.decision, "一致時だけ許可"]);
  await act(page, "review");
  await checkWidths("#review dd p:visible", [checks.fixed.decision]);
  await act(page, "ask");
  await checkWidths("#tests p:visible", ["照合処理", "ください。", "許可・拒否"]);
  await act(page, "read");
  await checkWidths("#decide dd:visible", [allow, reject, "一致・不一致", "許可・拒否"]);
  await act(page, "hold");
  await checkWidths("#reflection p:visible", [allow, reject, checks.fixed.decision, "依頼", "モデル検査", "繰り返しましょう"]);
  await page.locator("#reflection summary").filter({ hasText: "モデル検査" }).click();
  await checkWidths("#reflection li:visible", [allow, reject, checks.fixed.decision]);
}

test("Japanese terms stay together on narrow screens", (t) => checkJapaneseWrapping(t, false));
test("Japanese terms stay together on narrow screens without auto-phrase", (t) => checkJapaneseWrapping(t, true));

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
