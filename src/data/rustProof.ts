import { version } from "./pddKit.ts";

export const rustProof = {
  source: `Verus · PDD Kit ${version} の事前記録`,
  url: "https://github.com/kouboyz/learn-pdd-kit/blob/main/docs/examples/rust/README.md#手元で-3-回実行する",
  command: "pdd-kit tool verus trust",
  filename: "src/lib.rs",
  failureOutput: "error: postcondition not satisfied",
  successOutput: "verified login_decision::login",
  runtimeOutput: "2 passed; 0 failed",
  note: "検証器Verusでloginを直接検証しました。モデルとの対応や外部の照合は証明していません。計画は草案で、正式な証明手順（pdd-prove）は未完了です。",
} as const;
