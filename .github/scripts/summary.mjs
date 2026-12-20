import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const { PDD_UNIT: unit, PDD_REPORT_DIR: dir, PDD_RESULT: result, PDD_QUALITY, GITHUB_STEP_SUMMARY } = process.env;
if (!["Review", "Progress"].includes(unit)) throw new Error("Unknown PDD_UNIT");
const quality = PDD_QUALITY === "true";
const rows = [];
let invalid = false;

// A failing step can leave partial reports. Never interpolate arbitrary log or JSON text into Markdown.
function row(label, file, render) {
  let detail;
  try {
    const text = readFileSync(join(dir, file), "utf8");
    detail = render(file.endsWith(".json") ? JSON.parse(text) : text);
  } catch (error) {
    detail = error.code === "ENOENT" ? "記録なし" : "読み取り不能";
    invalid = true;
  }
  rows.push(`| ${label} | ${detail} | \`${file}\` |`);
}

function count(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error("Invalid count");
  return value.toLocaleString("ja-JP");
}

for (const name of [`MC${unit}`, `${unit}Spots`]) {
  row(`TLC · ${name}`, `${name}.log`, (log) => {
    const pass = log.match(/^PASS: TLC explored all (\d+) distinct reachable states/m);
    if (!pass || !log.includes(", 0 states left on queue")) {
      invalid = true;
      return /^COUNTEREXAMPLE:/m.test(log) ? "反例あり" : "完了を確認できず";
    }
    return `違反なし（固有 ${count(Number(pass[1]))} 状態、未探索 0）`;
  });
}
row("故障注入", "negative.log", (log) => {
  const confirmed = log.match(/^CLI 1, TLC 12$/gm)?.length ?? 0;
  if (!confirmed) invalid = true;
  return `想定した反例を ${confirmed} 件確認`;
});
row("TypeScript との照合", "diff.json", (d) => {
  if (d.disagreements !== 0 || d.errors.length !== 0) invalid = true;
  return `生成 ${count(d.cases)} 列、境界 ${count(d.edge_cases)} 列、不一致 ${count(d.disagreements)} 件、エラー ${count(d.errors.length)} 件`;
});

if (quality) {
  for (const [kind, label] of [["spec", "仕様"], ["model", "モデル"]]) {
    row(`${label}の変異検査`, `${kind}.json`, (m) => {
      const survived = m.mutants.filter((mutant) => mutant.outcome === "survived").length;
      return `生成 ${count(m.generated)} 件、検出 ${count(m.killed)} 件、未検出 ${count(survived)} 件、判定不能 ${count(m.unviable)} 件、時間切れ ${count(m.timed_out)} 件`;
    });
  }
  row("計画段階の品質判定", "gate.json", (gate) => {
    if (gate.pass === true && gate.status === "pass") return "合格";
    invalid = true;
    return gate.status === "pending-review" ? "レビュー待ち" : "不合格";
  });
}

const statuses = { success: "成功", failure: "失敗", skipped: "未実行", cancelled: "中止" };
const status = invalid && result === "success" ? "検証記録に問題あり" : statuses[result];
const summary = [
  `## ${unit} · ${quality ? "詳細検証" : "通常検証"} · ${status}`,
  "",
  "| 検査 | 結果 | Artifact 内の記録 |",
  "| --- | --- | --- |",
  ...rows,
  "",
  "TLC の結果は指定した有限モデルに対するものです。操作列の照合は TypeScript の形式証明ではありません。",
  "",
].join("\n");
appendFileSync(GITHUB_STEP_SUMMARY, summary);
writeFileSync(join(dir, "summary.md"), summary);
if (invalid && result === "success") process.exitCode = 1;
