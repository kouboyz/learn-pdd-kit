export const comparisonCommand = "node --test login.test.js";

// Both screens use the same inputs and the same reference model.
export const comparisonCases = [
  { matches: false, model: false, before: false, after: false },
  { matches: true, model: true, before: false, after: true },
] as const;

export const comparison = {
  plan: "同じ照合結果をモデルと実装に渡し、ログインの判定を比べる",
  prompt: "ケース03のモデルとPRの判定を比べてください。",
  error: "照合結果が「一致」のとき、モデルは許可しますが、実装は拒否しています。",
  cause: "PRの判定はまだ全員拒否です。同じ判定をRustで書くと、証明にも失敗します。",
  repair: "モデルの条件を保って判定を直し、同じ条件で教材のRust関数も証明してください。",
  change: "判定だけを直しました。再検査したら、同じ修正を加えたRust関数の証明記録も見てみましょう。",
  result: "証明したのは教材のRust関数だけです。",
  limit: "照合処理は証明の対象外です。試していない入力は残っています。",
  warning: "照合ミスは残っています。修正後は「Mugi42」でもログインできます。",
  patch: [
    { type: "context", code: "function allowLogin(matches) {" },
    { type: "remove", code: "  return false" },
    { type: "add", code: "  return matches" },
    { type: "context", code: "}" },
  ],
} as const;
