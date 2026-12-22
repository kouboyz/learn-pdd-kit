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
    prompt: "PDD Kitで、このPRのRust関数「login」を検証する計画を立ててください。",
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
    explanation: "実際の計画は plans/__plan__.md からたどれます。ここでは承認の流れを体験します。モデルで仕様を検査し、Verusという検証器でRust関数が仕様を満たすと証明します。照合処理は別にテストするので、入力例を選びます。",
    source: `${readme}#review-the-plan`,
  },
  predict: {
    stage: "モデル検査",
    prompt: "PRと同じ判定をするモデルで、今の仕様を試してください。",
    explanation: "PDD Kitを使うエージェントは、モデルのコピーを一か所だけ変え、検査で誤りを見つけられるか試せます。ここではPRにすでにある誤りを見つけられるか予想します。",
    source: `${docs}/packages/core/docs/spec-quality.md#how-the-checks-work`,
  },
  records: {
    stage: "モデル検査",
    prompt: "仕様だけを変えた場合と、判定だけを変えた場合の検査結果を比べてください。",
    explanation: "エージェントは TLA+ で書いたモデルを TLC で検査できます。ここでは事前の記録を読み、仕様と判定のどちらを見直すか考えます。実装の正しさはこの検査だけでは証明できません。",
    source: `${backends}#which-backend-proves-your-code`,
  },
  mismatch: {
    stage: "PR判断",
    prompt: "計画の2条件をloginの事後条件に書き、証明に失敗した箇所を見せてください。",
    explanation: "事後条件は関数が返す値についての約束です。Verusが指したのは14行目の約束です。一致の例で失敗することは単体テストで確認しました。",
    source: `${readme}#start-the-proof`,
  },
  patch: {
    stage: "PR判断",
    prompt: "事後条件を変えずにloginを直し、同じ条件で証明をやり直してください。",
    explanation: "エージェントが実装を直すたびに、守りたい条件が弱められていないか確認します。ここでは2条件をそのままにして、返す値を1行だけ変えます。",
    source: `${readme}#start-the-proof`,
  },
  rechecked: {
    stage: "PR判断",
    prompt: "修正したloginについて、証明の範囲とテストした具体例を分けて報告してください。",
    explanation: "本来のpdd-proveは計画のレビューを経て進めます。この演習では、草案の条件でVerusを直接動かした記録を読みます。表はモデルと単体テストの比較です。両者の対応は証明していません。",
    source: `${readme}#read-the-report-with-your-agent`,
  },
  review: {
    stage: "PR判断",
    prompt: "ログイン判定について、証明したこと、テストしたこと、仮定したことを分けてください。",
    explanation: "エージェントの報告を読み、マージに必要な確認がそろったか判断します。loginの入力は照合後の真偽値です。照合が正しいと仮定できるか、計画に戻って確認します。",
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
    explanation: "計画で仮定を切り分けたので、モデルの外で何をテストするかが分かります。ここではRustのassert!で照合結果が期待どおりかを調べます。!check は不一致を期待する書き方です。演習ではテストコードの作成と実行を再現しています。端末でコマンドを実行することはありません。",
    source: `${readme}#what-does-pdd-kit-add-to-a-verifier`,
  },
  tests: {
    stage: "PR判断",
    prompt: "照合テストの入力と、期待した値、実際に返った値を並べてください。",
    explanation: "モデル検査では、照合後にログインを許可するかどうかを調べました。ここでは、その手前でパスワードを照合する処理に、計画した入力例を渡したときの動作を再現します。",
    source: `${readme}#what-does-pdd-kit-add-to-a-verifier`,
  },
  decide: {
    stage: "PR判断",
    prompt: "モデルで検査した条件、テストで確かめた例、残っている仮定を分けて報告してください。",
    explanation: "検証レポートでは、どの範囲が証明され、何をテストし、何を正しいと仮定しているかを区別します。今回の証明はPRのloginが守る2条件です。外部の照合テストは、選んだ入力例でのシミュレーションです。",
    source: `${readme}#read-the-report-with-your-agent`,
  },
  reflection: {
    stage: "振り返り",
    prompt: "次の変更でもモデル検査とloginの証明をCIで繰り返せるようにしてください。",
    explanation: "エージェントは pdd-ship スキルで検証手順をCIに組み込めます。どの条件を毎回確かめたいか伝えましょう。この演習では提案までで、CIの設定は変わりません。",
    source: `${backends}#add-the-gate-to-ci`,
  },
} as const satisfies Record<State["step"], Guidance>;
