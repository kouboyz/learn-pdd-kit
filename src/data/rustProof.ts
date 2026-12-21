import { version } from "./pddKit.ts";

export const rustProof = {
  source: `Verus · PDD Kit ${version} の事前記録`,
  url: "https://github.com/kouboyz/learn-pdd-kit/blob/main/docs/examples/rust/README.md#手元で-3-回実行する",
  failure: "全員拒否は「一致なら許可」に違反。",
  success: "照合結果が真なら許可、偽なら拒否。",
  failureOutput: "error: postcondition not satisfied",
  successOutput: "verified login_decision::login",
  runtimeOutput: "2 passed; 0 failed",
  note: "検証器Verusで教材のRust関数を直接検証しました。計画は草案で、正式な証明手順（pdd-prove）は未完了です。",
} as const;
