// Run after npm run build with node --test tests/built-hands-on.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { unzipSync } from "fflate";
import { checks } from "../src/data/checks.ts";
import { version } from "../src/data/pddKit.ts";

const page = (path) => readFileSync(new URL(`../dist/${path}index.html`, import.meta.url), "utf8");
const lesson = page("hands-on/");
const configs = ["01-weak.cfg", "02-strong.cfg", "03-fixed.cfg"];
const codeBlocks = (html) => [...html.matchAll(/<pre\b[^>]*>\s*<code\b[^>]*>(.*?)<\/code>/gs)]
  .map(([, text]) => text.trim());
const snippets = codeBlocks(lesson);
const outsideDetails = lesson.replace(/<details\b.*?<\/details>/gs, "");
const details = [...lesson.matchAll(/<details\b([^>]*)>(.*?)<\/details>/gs)];
const record = details.find(([, attrs]) => attrs.includes('class="results"'));

test("the catalog links to the hands-on lesson, and the review offers it only at reflection", () => {
  const review = page("review/");
  const links = (html) => [...html.matchAll(/<a\b[^>]*\shref=["']([^"']*hands-on\/?)["']/g)]
    .map(([, url]) => url);
  const reflection = review.match(/<section\b[^>]*\sid=["']reflection["'][^>]*>.*?<\/section>/s);
  assert.ok(reflection);
  assert.ok(links(page("")).includes("/learn-pdd-kit/hands-on/"));
  assert.deepEqual(links(page("lessons/login/")), []);
  assert.deepEqual(links(review), ["/learn-pdd-kit/hands-on/"]);
  assert.deepEqual(links(reflection[0]), links(review));
  assert.match(lesson, /href=["']\/learn-pdd-kit\/["']/);
});

test("Copilot is selected and only its instructions are visible initially", () => {
  const options = [...lesson.matchAll(/<option\b[^>]*\svalue=["']([^"']+)["'][^>]*>/g)];
  assert.deepEqual(options.map(([, id]) => id).sort(), ["claude", "codex", "copilot", "manual"]);
  const selected = options.find(([tag]) => /\sselected\b/.test(tag)) ?? options[0];
  assert.equal(selected[1], "copilot");
  for (const [, id] of options) {
    const parts = [...lesson.matchAll(/<[^>]+\sdata-for=["']([^"']+)["'][^>]*>/g)]
      .filter(([, key]) => key === id);
    assert.ok(parts.length > 0, id);
    for (const [tag] of parts) assert.equal(/\shidden\b/.test(tag), id !== "copilot", tag);
  }
});

test("all three agents receive the same prompt without giving away the results", () => {
  const prompts = snippets.filter((text) => text.includes("Login.tla") && !text.startsWith("pdd-kit "));
  assert.equal(prompts.length, 3);
  assert.equal(new Set(prompts).size, 1);
  assert.deepEqual(prompts[0].match(/[\w-]+\.cfg/g), configs);
  for (const file of configs) {
    assert.ok(prompts[0].includes(`pdd-kit tool tla tlc --config ${file} Login.tla`));
  }
  assert.match(prompts[0], /ファイルは変更せず/);
  assert.match(prompts[0], /設定の違いは解説せず/);
  assert.match(prompts[0], /反例.*違反した条件.*入出力.*終了値が1でも次へ進んで/);
  assert.match(prompts[0], /実行エラー.*検査未完了.*止めて/);
  assert.doesNotMatch(prompts[0], /PASS|COUNTEREXAMPLE|matches\s*=|allowed\s*=|AllowMatch/i);
});

test("the ZIP contains the four original model files and the MIT license, byte for byte", () => {
  const link = lesson.match(/<a\b[^>]*\sdownload=["']login-model\.zip["'][^>]*>/);
  assert.ok(link);
  const data = link[0].match(/href=["']data:application\/zip;base64,([^"']+)["']/);
  assert.ok(data);
  const files = unzipSync(Buffer.from(data[1], "base64"));
  const { LICENSE, ...modelFiles } = files;
  assert.deepEqual(Buffer.from(LICENSE), readFileSync(new URL("../LICENSE", import.meta.url)));
  assert.deepEqual(Object.keys(modelFiles).sort(), [...configs, "Login.tla"]);
  for (const [name, bytes] of Object.entries(modelFiles)) {
    const original = readFileSync(new URL(`../docs/examples/login/${name}`, import.meta.url));
    assert.deepEqual(Buffer.from(bytes), original, name);
  }
});

test("the direct CLI commands match the order of the collapsed, previously recorded checks", () => {
  const commands = snippets.filter((text) => text.startsWith("pdd-kit tool tla tlc "));
  assert.deepEqual(commands, configs.map((file) => `pdd-kit tool tla tlc --config ${file} Login.tla`));
  assert.ok(record);
  assert.doesNotMatch(record[1], /\sopen\b/);
  assert.match(record[2], /事前/);
  assert.doesNotMatch(record[2], /pdd-kit tool tla tlc/);
  assert.deepEqual(record[2].match(/[\w-]+\.cfg/g), configs);
  assert.deepEqual(record[2].match(/PASS|COUNTEREXAMPLE/g), ["PASS", "COUNTEREXAMPLE", "PASS"]);
  assert.match(record[2], /matches = TRUE\s+allowed = FALSE/);
});

test("both paths explain how to distinguish a counterexample from an incomplete or failed run", () => {
  const text = outsideDetails.replace(/<[^>]*>/g, "");
  assert.match(text, /COUNTEREXAMPLE.*記録して次へ/);
  assert.match(text, /ERROR.*UNCHECKED.*止めて/);
  assert.match(text, /PDD Kitの終了値1.*exit 12.*TLC/);
});

test("learners get clues before the question and see the actual changes only in the answer", () => {
  assert.match(outsideDetails, /\.cfg.*?1行.*?INVARIANT.*?DenyAll.*?どちらで仕様/s);
  const rows = record[2].match(/<li\b.*?<\/li>/gs);
  assert.equal(rows.length, 3);
  Object.values(checks).forEach(({ label, result }, index) => {
    assert.ok(rows[index].includes(label) && rows[index].includes(result), label);
  });
  assert.match(rows[1], /02-strong\.cfg.*?仕様.*?INVARIANT AllowMatch.*?matches = TRUE/s);
  assert.match(rows[2], /03-fixed\.cfg.*?判定.*?DenyAll = TRUE → FALSE/s);
  assert.doesNotMatch(lesson.replace(record[2], ""), /AllowMatch|DenyAll\s*=|matches\s*=|allowed\s*=/);
});

test("setup targets one CLI at a time and also offers agent-free installation", () => {
  const install = `curl -fsSL https://raw.githubusercontent.com/githubnext/pdd-kit/${version}/scripts/install.sh | bash -s -- --version ${version}`;
  const installs = snippets.filter((line) => line.startsWith("curl -fsSL "));
  assert.equal(installs.length, 4);
  const setup = details.find(([, attrs]) => attrs.includes('class="install"'))[2];
  const groups = setup.split(/(?=<div\b[^>]*\sdata-for=)/).slice(1);
  assert.equal(groups.length, 4);
  for (const id of ["copilot", "codex", "claude"]) {
    const group = groups.find((html) => html.includes(`data-for="${id}"`));
    assert.ok(group, id);
    const commands = codeBlocks(group).filter((line) => line.includes("--agents"));
    assert.equal(commands.length, 2);
    assert.equal(commands[0], `${install} --agents ${id}`);
    assert.equal(commands[1], `pdd-kit setup --agents ${id}`);
  }
  const manual = groups.find((html) => html.includes('data-for="manual"'));
  assert.ok(codeBlocks(manual).includes(`${install} --minimal`));
  assert.doesNotMatch(manual, /--agents/);
});

test("check GitHub authentication before separate tool installation and readiness commands", () => {
  assert.deepEqual(snippets.filter((line) => /^(gh auth status|pdd-kit tool tla (install|ready))/.test(line)), [
    "gh auth status --hostname github.com",
    "pdd-kit tool tla install",
    "pdd-kit tool tla ready",
  ]);
  assert.match(lesson, /gh auth status --hostname github\.com.*?gh auth login.*?pdd-kit tool tla install/s);
});
