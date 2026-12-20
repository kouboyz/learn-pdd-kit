// Run after npm run build with node --test tests/built-hands-on.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { unzipSync } from "fflate";

const page = (path) => readFileSync(new URL(`../dist/${path}index.html`, import.meta.url), "utf8");
const lesson = page("hands-on/");
const configs = ["01-weak.cfg", "02-strong.cfg", "03-fixed.cfg"];
const snippets = [...lesson.matchAll(/<pre\b[^>]*>\s*<code\b[^>]*>(.*?)<\/code>/gs)]
  .map(([, text]) => text.trim());

test("only the reflection links to the hands-on page under the project base", () => {
  const review = page("review/");
  const links = (html) => [...html.matchAll(/<a\b[^>]*\shref=["']([^"']*hands-on\/?)["']/g)]
    .map(([, url]) => url);
  const reflection = review.match(/<section\b[^>]*\sid=["']reflection["'][^>]*>.*?<\/section>/s);
  assert.ok(reflection);
  assert.deepEqual(links(page("")), []);
  assert.deepEqual(links(review), ["/learn-pdd-kit/hands-on/"]);
  assert.deepEqual(links(reflection[0]), links(review));
  assert.match(lesson, /href=["']\/learn-pdd-kit\/["']/);
});

test("Copilot is selected and only its instructions are visible initially", () => {
  const options = [...lesson.matchAll(/<option\b[^>]*\svalue=["']([^"']+)["'][^>]*>/g)];
  assert.deepEqual(options.map(([, id]) => id).sort(), ["claude", "codex", "copilot"]);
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
  assert.match(prompts[0], /反例.*次へ/);
  assert.doesNotMatch(prompts[0], /PASS|COUNTEREXAMPLE|matches\s*=|allowed\s*=|AllowMatch/i);
});

test("the ZIP contains exactly the four original model files, byte for byte", () => {
  const link = lesson.match(/<a\b[^>]*\sdownload=["']login-model\.zip["'][^>]*>/);
  assert.ok(link);
  const data = link[0].match(/href=["']data:application\/zip;base64,([^"']+)["']/);
  assert.ok(data);
  const files = unzipSync(Buffer.from(data[1], "base64"));
  assert.deepEqual(Object.keys(files).sort(), [...configs, "Login.tla"]);
  for (const [name, bytes] of Object.entries(files)) {
    const original = readFileSync(new URL(`../docs/phase3/model/${name}`, import.meta.url));
    assert.deepEqual(Buffer.from(bytes), original, name);
  }
});

test("the direct CLI commands match the order of the collapsed, previously recorded checks", () => {
  const commands = snippets.filter((text) => text.startsWith("pdd-kit tool tla tlc "));
  assert.deepEqual(commands, configs.map((file) => `pdd-kit tool tla tlc --config ${file} Login.tla`));
  const record = [...lesson.matchAll(/<details\b([^>]*)>(.*?)<\/details>/gs)]
    .find(([, , content]) => content.includes("matches = TRUE"));
  assert.ok(record);
  assert.doesNotMatch(record[1], /\sopen\b/);
  assert.match(record[2], /事前/);
  assert.doesNotMatch(record[2], /pdd-kit tool tla tlc/);
  assert.deepEqual(record[2].match(/[\w-]+\.cfg/g), configs);
  assert.deepEqual(record[2].match(/PASS|COUNTEREXAMPLE/g), ["PASS", "COUNTEREXAMPLE", "PASS"]);
  assert.match(record[2], /allowed = FALSE/);
});

test("setup targets one CLI at a time and also offers agent-free installation", () => {
  const installs = snippets.filter((text) => text.startsWith("curl -fsSL"));
  assert.equal(installs.length, 4);
  for (const mode of ["--agents copilot", "--agents codex", "--agents claude", "--minimal"]) {
    assert.ok(installs.some((line) => line.endsWith(`--version 0.0.12 ${mode}`)), mode);
  }
  for (const agent of ["copilot", "codex", "claude"]) {
    assert.ok(snippets.includes(`pdd-kit setup --agents ${agent}`));
  }
  assert.ok(snippets.some((text) => text.includes("pdd-kit tool tla ready")));
});
