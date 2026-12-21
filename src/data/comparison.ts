export const comparisonCommand = "node --test login.test.js";

// Both screens use the same inputs and the same reference model.
export const comparisonCases = [
  { matches: false, model: false, before: false, after: false },
  { matches: true, model: true, before: false, after: true },
] as const;

export const comparison = {
  plan: "同じ照合結果をモデルと実装に渡し、ログインの判定を比べる",
  prompt: "ケース03のモデルと、このPRの判定コードを比べてください。",
  error: "パスワードが一致したとき、モデルはログインを許可しますが、実装は拒否しています。",
  cause: "演習4で直したのはモデルです。PRの判定コードはまだ全員を拒否しています。",
  repair: "モデルは変えずに、パスワードが一致したときだけ許可するように実装を直してください。",
  change: "照合結果にかかわらず拒否していた箇所を直しました。同じ2通りの入力でもう一度比べましょう。",
  result: "修正後は、正しいパスワードなら許可し、間違っていれば拒否します。",
  limit: "2通りの判定が一致しても、実装全体の正しさは証明できません。",
  patch: [
    { type: "context", code: "function allowLogin(matches) {" },
    { type: "remove", code: "  return false" },
    { type: "add", code: "  return matches" },
    { type: "context", code: "}" },
  ],
} as const;
