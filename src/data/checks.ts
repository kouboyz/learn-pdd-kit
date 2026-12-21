import { version } from "./pddKit.ts";

export const modelChecking = "ログイン判定の仕組みを単純化したものが「モデル」です。モデル検査では、起こりうる動作が仕様に合うかを調べます。";
export const predictionContext = [
  "今の仕様で不具合を見つけられるか、",
  "わざと全員を拒否する判定で試します。",
] as const;

export const predictions = {
  pass: "条件を満たす",
  violation: "条件に違反する",
} as const;

const denyAll = "全員を拒否";
const reject = "違えば拒否";
const both = "違えば拒否、正しければ許可";

// The numbers match the configurations in docs/examples/login, regardless of the initial answer.
export const checks = {
  unspecified: { label: "01 元の依頼だけ", decision: denyAll, conditions: reject, result: "PASS" },
  required: { label: "02 一致時の許可を追加", decision: denyAll, conditions: both, result: "COUNTEREXAMPLE" },
  fixed: { label: "03 ログイン判定を修正", decision: "一致したときだけ許可", conditions: both, result: "PASS" },
} as const;

export const configFiles = {
  unspecified: "01-weak.cfg",
  required: "02-strong.cfg",
  fixed: "03-fixed.cfg",
} as const satisfies Record<keyof typeof checks, string>;

export const counterexample = {
  input: "matches = TRUE",
  output: "allowed = FALSE",
  explanation: "（正しければ許可）に違反。正しいパスワードでも拒否されました。",
} as const;

export const checking = {
  source: "事前のモデル検査記録",
  scope: `TLA+で書いたモデルをTLCで検査した記録です（PDD\u00a0Kit\u00a0${version}）。`,
  language: "ログイン判定の仕組みや、守るべき条件を記述するために使った言語です。",
  tool: "TLA+で書いたモデルを検査し、条件に違反する例を探すツールです。",
  pass: "この設定でモデルが取りうるすべての状態を調べ、条件違反は見つかりませんでした。",
  violation: "条件に違反する具体例（反例）が見つかりました。この例では、正しいパスワードでもログインを拒否されました。",
  limits: "モデルの入力はパスワードが一致する場合と、しない場合の2通りです。実際のコードが仕様を満たすことは証明していません。",
  gap: "01では、一致したときの動作は未指定です。全員を拒否しても「違えば拒否」は守れます。",
  remove: "元の依頼だけでも、この問題に気づけますか？ 条件を一つ外して比べましょう。",
  add: "正しいパスワードで入れない問題を見つけるには、どんな条件が必要でしょうか？",
  restore: "01で見逃した拒否を防ぐため、02の条件に戻してから判定を直しましょう。",
  goal: "01と02の違いは仕様だけです。両条件を守るにはどう直しますか？",
  fix: "02の両条件を保ち、03で判定だけを直すと、違反は見つかりませんでした。",
} as const;
