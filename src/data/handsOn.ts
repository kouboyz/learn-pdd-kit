import { checks, configFiles, counterexample } from "./checks";
import { docs, version } from "./pddKit.ts";

export const agents = [
  {
    id: "copilot",
    label: "GitHub Copilot CLI",
    install: "npm install -g @github/copilot",
    check: "copilot plugin list",
    expected: "pdd-kit@pdd-kit が enabled になっているか確認します。",
    login: "初回はCopilot CLIで /login と入力し、GitHubにサインインします。",
    guide: "https://docs.github.com/ja/copilot/get-started/cli-quickstart",
    note: "Copilot Free の無料枠で3回とも検査できるかは未確認です。利用枠が足りないときは「AIを使わずに実行」を選べます。",
  },
  {
    id: "codex",
    label: "Codex CLI",
    install: "npm install -g @openai/codex",
    check: "codex mcp list",
    expected: "pdd-kit と pldb が表示されるか確認します。",
    login: "初回は画面の案内に従って Codex にサインインします。",
    guide: "https://developers.openai.com/codex/cli/",
    note: "Codex を利用できるアカウントが必要です。",
  },
  {
    id: "claude",
    label: "Claude Code",
    install: null,
    check: "claude plugin details pdd-kit@pdd-kit",
    expected: "スキルと2つのサーバー（pdd-kit、pldb）が表示されるか確認します。",
    login: "初回は Claude Code にサインインします。",
    guide: "https://code.claude.com/docs/ja/quickstart",
    note: "Claude Code を利用できるアカウントが必要です。",
  },
] as const;

const gettingStarted = `${docs}/docs/getting-started`;
export const guide = `${gettingStarted}/installation.md`;
export const troubleshooting = `${gettingStarted}/troubleshooting.md`;
export const installer = `https://raw.githubusercontent.com/githubnext/pdd-kit/${version}/scripts/install.sh`;
export function installCommand(agent?: (typeof agents)[number]["id"]) {
  const mode = agent ? `--agents ${agent}` : "--minimal";
  return `curl -fsSL ${installer} | bash -s -- --version ${version} ${mode}`;
}

export const model = "Login.tla";
export const runs = [
  {
    file: configFiles.unspecified,
    result: checks.unspecified.result,
    change: checks.unspecified.label,
    explanation: "「違えば拒否」だけなら、一致したときの動作は自由です。全員を拒否しても条件を満たします。",
  },
  {
    file: configFiles.required,
    result: checks.required.result,
    change: checks.required.label,
    target: "仕様の変更",
    diff: "INVARIANT AllowMatch",
    explanation: "全員を拒否する判定が、追加した条件 AllowMatch（正しければ許可）に違反しました。",
    trace: `${counterexample.input}\n${counterexample.output}`,
  },
  {
    file: configFiles.fixed,
    result: checks.fixed.result,
    change: checks.fixed.label,
    target: "判定の変更",
    diff: "DenyAll = TRUE → FALSE",
    explanation: "DenyAll を TRUE（全員を拒否）から FALSE（一致したときだけ許可）に変更。両条件への違反は見つかりませんでした。",
  },
];

export function checkCommand(file: string) {
  return `pdd-kit tool tla tlc --config ${file} ${model}`;
}

export const prompt = `PDD Kit でログイン判定を検査してください。
ファイルは変更せず、次のコマンドを1行ずつ順に実行してください。

${runs.map(({ file }) => checkCommand(file)).join("\n")}

設定の違いは解説せず、各回の判定語を示してください。
反例が出たら違反した条件と入出力を記録し、終了値が1でも次へ進んでください。
実行エラーや検査未完了の場合は、そこで止めて理由を教えてください。`;

export const prPrompt = `PDD Kitを使って、このPRの変更内容を調べてください。
守るべき条件と、正しいと仮定する処理を分けてください。
仕様が不足していても検査を通ってしまう例を挙げ、
曖昧な点は私に質問してください。
まずは検証計画を作成するところまで進めてください。`;
