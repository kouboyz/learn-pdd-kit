import { version } from "./pddKit.ts";

export const modelChecking = "ログイン判定の仕組みを単純化したものが「モデル」です。モデル検査では、起こりうる動作が仕様に合うかを調べます。";
export const predictionContext = "PRのloginは常にfalseを返し、全員を拒否します。今の仕様でこの誤りに気づけるか、モデルで試します。";

export const predictions = {
  pass: "条件を満たす",
  violation: "条件に違反する",
} as const;

const denyAll = "全員を拒否";
const reject = "違えば拒否";
const both = "違えば拒否、正しければ許可";

// The numbers match the configurations in docs/examples/login, regardless of the initial answer.
export const checks = {
  unspecified: { label: "ケース01 元の依頼だけ", decision: denyAll, conditions: reject, result: "PASS" },
  required: { label: "ケース02 条件を追加", decision: denyAll, conditions: both, result: "COUNTEREXAMPLE" },
  fixed: { label: "ケース03 判定を修正", decision: "一致したときだけ許可", conditions: both, result: "PASS" },
} as const;

export const configFiles = {
  unspecified: "01-weak.cfg",
  required: "02-strong.cfg",
  fixed: "03-fixed.cfg",
} as const satisfies Record<keyof typeof checks, string>;

export const counterexample = {
  input: "matches = TRUE",
  output: "allowed = FALSE",
  explanation: "正しいパスワードでも拒否されました。",
} as const;

export const checking = {
  source: "事前のモデル検査記録",
  scope: `TLA+のモデルをTLCで検査（PDD\u00a0Kit\u00a0${version}）`,
  cases: "「ケース」は仕様と判定の組み合わせです。",
  numbering: "番号は設定ファイル名の先頭の数字です。演習2の回答によって、ケース01とケース02のどちらを先に見るかが変わります。",
  language: "ログイン判定の仕組みや、守るべき条件を記述するために使った言語です。",
  tool: "TLA+で書いたモデルを検査し、条件に違反する例を探すツールです。",
  pass: "この設定でモデルが取りうるすべての状態を調べ、条件違反は見つかりませんでした。",
  violation: "条件に違反する具体例（反例）が見つかりました。この例では、正しいパスワードでもログインを拒否されました。",
  limits: "モデルの入力はパスワードが一致する場合と、しない場合の2通りです。実際のコードが仕様を満たすことは証明していません。",
  gap: "ケース01は合格です。でも、正しいパスワードでも入れません。「違えば拒否」だけではこの不具合を見逃します。",
  remove: "「正しければ許可」を外しても、全員を拒否する判定は条件違反ですか？",
  add: "「正しければ許可」を計画に加えて確かめますか？",
  restore: "ケース02の条件に戻して、全員を拒否する判定を直しましょう。",
  goal: "ケース02では全員拒否が条件違反です。次は仕様を変えずに判定を直します。",
  fix: "モデルは両方の条件を満たしました。PRのloginはまだ全員を拒否します。この2条件をコードに書き、検証器Verusで証明を試します。",
} as const;
