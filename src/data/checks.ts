export const predictionContext = "利用者が困る動作を今の仕様で見つけられるか試すため、この教材ではわざと全員を拒否する判定を用意しました。";

export const predictions = {
  pass: "条件を満たす",
  violation: "条件に違反する",
} as const;

const denyAll = "全員を拒否";
const reject = "違えば拒否";
const both = "違えば拒否、正しければ許可";

// Summaries from docs/vision.md, in the order recorded.
export const checks = {
  unspecified: { decision: denyAll, conditions: reject, result: "PASS" },
  required: { decision: denyAll, conditions: both, result: "COUNTEREXAMPLE" },
  fixed: { decision: "一致したときだけ許可", conditions: both, result: "PASS" },
} as const;

export const counterexample = {
  input: "matches = TRUE",
  output: "allowed = FALSE",
  explanation: "パスワードが正しいのに拒否された一件です。「正しければ許可」に違反しています。",
} as const;

export const checking = {
  source: "事前のモデル検査結果の要約",
  scope: "PDD Kit 0.0.12 経由で TLC を使い、TLA+ の有限モデルを検査した記録です。",
  pass: "PASS は、その設定で到達できる状態に条件違反が見つからなかったという意味です。",
  limits: "判定を単純化したモデルだけを調べています。ブラウザで検査を実行したわけではなく、Rust 実装の証明や pdd-prove の全工程も行っていません。",
  gap: "「違えば拒否」だけなら、正しいパスワードで拒否しても条件を満たします。",
  comparison: "一覧の上の2件は、全員を拒否する判定のまま、仕様だけを変えた記録です。",
  goal: "登録済みの人が正しいパスワードで入れるように、「正しければ許可」も必要です。",
  fix: "反例が出たときの両条件を保ち、判定だけを「一致したときだけ許可」に直すと、違反は見つかりませんでした。",
} as const;
