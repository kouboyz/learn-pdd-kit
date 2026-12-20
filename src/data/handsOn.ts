import { checks, counterexample } from "./checks";

export const agents = [
  {
    id: "copilot",
    label: "GitHub Copilot CLI",
    install: "npm install -g @github/copilot",
    check: "copilot plugin list",
    expected: "pdd-kit@pdd-kit が enabled になっているか確認します。",
    login: "サインインを求められたら /login を入力します。",
    guide: "https://docs.github.com/en/copilot/get-started/cli-quickstart",
    note: "Copilot Free の無料枠で3回とも検査できるかは未確認です。月の上限に達したら手順2の「AIを使わず」へ。",
  },
  {
    id: "codex",
    label: "Codex CLI",
    install: "npm install -g @openai/codex",
    check: "codex mcp list",
    expected: "pdd-kit と pldb が enabled になっているか確認します。",
    login: "初回は画面の案内に従って Codex にサインインします。",
    guide: "https://developers.openai.com/codex/cli/",
    note: "Codex を利用できるアカウントが必要です。",
  },
  {
    id: "claude",
    label: "Claude Code",
    install: null,
    check: "claude plugin details pdd-kit@pdd-kit",
    expected: "PDD Kit のスキルと MCP サーバーの一覧が表示されるか確認します。",
    login: "初回は Claude Code にサインインし、開いたフォルダーを確認します。",
    guide: "https://code.claude.com/docs/ja/quickstart",
    note: "Claude Code を利用できるアカウントが必要です。",
  },
] as const;

export const version = "0.0.12";
export const guide = `https://github.com/githubnext/pdd-kit/blob/${version}/docs/getting-started/installation.md`;
export const installer = `https://raw.githubusercontent.com/githubnext/pdd-kit/${version}/scripts/install.sh`;
export function installCommand(agent?: (typeof agents)[number]["id"]) {
  const mode = agent ? `--agents ${agent}` : "--minimal";
  return `curl -fsSL ${installer} | bash -s -- --version ${version} ${mode}`;
}

export const model = "Login.tla";
export const runs = [
  {
    file: "01-weak.cfg",
    result: checks.unspecified.result,
    change: "最初の仕様",
    explanation: "「違えば拒否」だけでは、一致したときの動作は未指定です。全員を拒否しても条件を満たします。",
  },
  {
    file: "02-strong.cfg",
    result: checks.required.result,
    change: "1→2 で仕様を変更",
    diff: "INVARIANT AllowMatch",
    explanation: "全員を拒否する判定のまま「正しければ許可」を追加。正しいパスワードでも拒否される例が見つかりました。",
    trace: `${counterexample.input}\n${counterexample.output}`,
  },
  {
    file: "03-fixed.cfg",
    result: checks.fixed.result,
    change: "2→3 で判定を変更",
    diff: "DenyAll = TRUE → FALSE",
    explanation: "2つの条件を保ち、一致したときだけ許可すると違反は見つかりませんでした。",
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
