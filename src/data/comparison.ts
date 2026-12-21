// Juxtapose the model's decisions with the Rust unit tests, not a refinement proof.
export const comparisonCases = [
  { matches: false, model: false, before: false, after: false },
  { matches: true, model: true, before: false, after: true },
] as const;

export const comparison = {
  plan: "不一致なら拒否。一致なら許可。",
  prompt: "この2条件をsrc/lib.rsのloginに書き、証明してください。",
  error: "一致なら許可する条件に違反。login(true) が false を返します。",
  cause: "最初のテストは不一致の1件だけでした。一致の例で試すと、loginはtrue（一致）を受け取ってもfalse（拒否）を返しました。",
  repair: "2つの条件は変えず、loginの実装だけ直してください。",
  change: "照合結果をそのまま返すように直しました。同じ条件で証明をやり直し、単体テストも確認しましょう。",
  result: "loginが両方の条件を満たすと証明できました。では、正しいパスワードの人だけが入れると言えるでしょうか？",
  notation: "ensuresは戻り値allowedが守る条件です。! は否定、==> は「左なら右」を表します。",
} as const;
