import { version } from "./pddKit.ts";

export const modelChecking = [
  "判定の仕組みを単純化したものが", "「モデル」です。",
  "モデルで起こりうる動作が", "仕様に合うかを、", "モデル検査で調べます。",
];
export const predictionContext = "利用者が困る動作を今の仕様で見つけられるか試すため、この教材ではわざと全員を拒否する判定を用意しました。";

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

export const counterexample = {
  input: "matches = TRUE",
  output: "allowed = FALSE",
  explanation: "（正しければ許可）に違反。正しいパスワードでも拒否されました。",
} as const;

export const checking = {
  source: "事前のモデル検査記録",
  scope: `モデルを表す言語はTLA+、検査ツールはTLCです。PDD Kit ${version}でTLCを実行した記録を読みます。`,
  pass: "PASS は、その設定で到達できる状態に条件違反が見つからなかったという意味です。",
  limits: "モデルの入力はパスワードが一致する場合と、しない場合の2通りです。実際のコードが仕様を満たすことは証明していません。",
  gap: "01では、一致したときの動作は未指定です。全員を拒否しても「違えば拒否」は守れます。",
  remove: "元の依頼だけで気づけますか？ 回答は残したまま条件を外して比べましょう。",
  add: "正しいパスワードで入れない問題を見つけるには、どんな条件が必要でしょうか？",
  restore: "01で見逃した拒否を防ぐため、02の条件に戻してから判定を直しましょう。",
  goal: "01と02の違いは仕様だけです。両条件を守るにはどう直しますか？",
  fix: "02の両条件を保ち、03で判定だけを直すと、違反は見つかりませんでした。",
} as const;
