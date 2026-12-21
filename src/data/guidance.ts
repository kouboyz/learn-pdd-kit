import type { State } from "../lib/review";
import { docs } from "./pddKit.ts";

export const stages = ["依頼", "意図", "仕様", "モデル検査", "PR判断", "振り返り"] as const;

const readme = `${docs}/README.md`;
const backends = `${docs}/packages/core/docs/proof-backends.md`;

type Guidance = {
  stage: typeof stages[number];
  prompt: string;
  explanation: string;
  source: string;
};

export const guidance = {
  request: {
    stage: "依頼",
    prompt: "PDD Kitで、このPRのログイン判定を検証する計画を立ててください。",
    explanation: "手元のプロジェクトでエージェントに依頼すると、コードやテストを読み、判断に迷う点を質問します。あなたはまず、どの処理を調べたいか伝えます。",
    source: `${readme}#run-your-first-verification-task`,
  },
  intent: {
    stage: "意図",
    prompt: "パスワードが一致したときの動作で、まだ決めていない点を教えてください。",
    explanation: "エージェントは PDD Kit のスキル「pdd-plan」に沿って、依頼だけでは決められない点を質問します。この演習では、そのやり取りを再現しています。パスワードが一致したらどうするかは、あなたが決めます。",
    source: `${docs}/apps/skills/core/pdd-plan/SKILL.md#1-settle-what-the-code-must-do`,
  },
  spec: {
    stage: "仕様",
    prompt: "ログイン判定が守る条件、前提にする仮定、検証方法を計画にまとめてください。",
    explanation: "実際の計画は plans/__plan__.md からたどれます。ここでは承認の流れを体験します。判定を単純化したモデルで仕様を検査し、その外にある照合処理を別にテストします。比べる入力を選び、何をどこまで確かめるか決めます。",
    source: `${readme}#review-the-plan`,
  },
  predict: {
    stage: "モデル検査",
    prompt: "判定をわざと変えたモデルで、今の仕様を試してください。",
    explanation: "PDD Kitを使うエージェントは、モデルのコピーを一か所だけ変え、検査で誤りを見つけられるか試せます。ここでは、教材で用意した判定の検査結果を予想します。",
    source: `${docs}/packages/core/docs/spec-quality.md#how-the-checks-work`,
  },
  records: {
    stage: "モデル検査",
    prompt: "仕様だけを変えた場合と、判定だけを変えた場合の検査結果を比べてください。",
    explanation: "エージェントは TLA+ で書いたモデルを TLC で検査できます。ここでは事前の記録を読み、仕様と判定のどちらを見直すか考えます。実装の正しさはこの検査だけでは証明できません。",
    source: `${backends}#which-backend-proves-your-code`,
  },
  review: {
    stage: "PR判断",
    prompt: "ログイン判定について、証明したこと、テストしたこと、仮定したことを分けてください。",
    explanation: "エージェントの報告を読み、マージに必要な確認がそろったか判断します。ここまで確認したのはモデルです。照合の仮定とPRの判定コードはまだ確認していません。",
    source: `${readme}#read-the-report-with-your-agent`,
  },
  gap: {
    stage: "PR判断",
    prompt: "照合結果が正しいという仮定を、どのテストで確かめられますか？",
    explanation: "エージェントは、正しさを仮定した外部の処理にもテストを提案できます。あなたは、照合を誤ると何が起きるか考え、追加で確かめたい例を伝えます。",
    source: `${readme}#what-does-pdd-kit-add-to-a-verifier`,
  },
  testCode: {
    stage: "PR判断",
    prompt: "検証計画で正しいと仮定した照合処理について、一致と不一致のテストコードを書いてください。",
    explanation: "計画で仮定を切り分けたので、モデルの外で何をテストするかが分かります。ここでは照合関数 match の戻り値を、assert.strictEqual で期待値と比べます。演習ではテストコードの作成と実行を再現しています。端末でコマンドを実行することはありません。",
    source: `${readme}#what-does-pdd-kit-add-to-a-verifier`,
  },
  tests: {
    stage: "PR判断",
    prompt: "照合テストの入力と、期待した値、実際に返った値を並べてください。",
    explanation: "モデル検査では、照合後にログインを許可するかどうかを調べました。今回はその手前でパスワードを照合する処理を、計画した入力例で模擬テストします。",
    source: `${readme}#what-does-pdd-kit-add-to-a-verifier`,
  },
  mismatch: {
    stage: "PR判断",
    prompt: "モデルと実装が違う結果を返した入力と、それぞれの判定を見せてください。",
    explanation: "PDD KitのTLA+の差分テストでは、実装がどんな入力でどう動いたかを記録し、モデルでその動作を再現できるか調べます。ここでは2通りの比較を模擬表示します。",
    source: `${docs}/packages/core/docs/spec-quality.md#how-the-checks-work`,
  },
  patch: {
    stage: "PR判断",
    prompt: "条件を変えずに判定を直し、教材のRust関数が両条件を満たすことも証明してください。",
    explanation: "結果が食い違ったら、どちらが意図した動作かを確認します。ここではPRの判定を直し、同じ修正を加えたRust関数の証明記録を読みます。正式な手順では計画をレビューしてから証明を依頼します。",
    source: `${readme}#what-does-pdd-kit-add-to-a-verifier`,
  },
  rechecked: {
    stage: "PR判断",
    prompt: "修正前と同じ入力で再検査し、直ったことと未確認の点を報告してください。",
    explanation: "差分テストでは、比較した入力について結果の違いを探します。テストした範囲で差がなくても、実装の正しさを証明したことにはなりません。",
    source: `${docs}/packages/core/docs/spec-quality.md#how-the-checks-work`,
  },
  decide: {
    stage: "PR判断",
    prompt: "モデルで検査した条件、テストで確かめた例、残っている仮定を分けて報告してください。",
    explanation: "検証レポートでは、どの範囲が証明され、何をテストし、何を正しいと仮定しているかを区別します。今回証明したのは教材のRust関数です。PRのJavaScriptは模擬テストで比較しました。",
    source: `${readme}#read-the-report-with-your-agent`,
  },
  reflection: {
    stage: "振り返り",
    prompt: "次の変更でもログイン判定のモデル検査をCIで繰り返せるようにしてください。",
    explanation: "エージェントは pdd-ship スキルで検証手順をCIに組み込めます。どの条件を毎回確かめたいか伝えましょう。この演習では提案までで、CIの設定は変わりません。",
    source: `${backends}#add-the-gate-to-ci`,
  },
} as const satisfies Record<State["step"], Guidance>;
