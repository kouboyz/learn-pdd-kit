import { matchingAssumption } from "./exercise.ts";

export const review = {
  simulation: "模擬PRです。GitHubへの投稿やマージは行いません。",
  suggestion: "演習3で正しいと仮定した照合処理は未確認です。テストを書きましょうか？",
  ask: "テストコードの作成を依頼する",
  gap: "パスワードが違うのに、照合処理が誤って「一致」と返したら、判定はその結果を信じてログインを許可しちゃうよ。今回のモデル検査では、照合の誤りは見つけられないんだ。",
  request: "パスワードが一致する場合と、1文字違う場合のテストを書いてください。",
  created: `演習3の仮定「${matchingAssumption}」をもとに、2つのテストを書きました。`,
  expectations: "登録した値と同じなら true（一致）、末尾が違えば false（不一致）を期待します。",
  result: "2例とも期待どおりです。ほかの入力で照合が正しく働くかは分かりません。",
  boundary: "ログイン判定のコードがモデルどおりに動くかも未確認です。",
  evidence: [
    {
      label: "事前のモデル検査",
      detail: "照合結果が正しいと仮定した修正後のモデルでは、「違えば拒否」「正しければ許可」の両条件に違反は見つかりませんでした。",
    },
    {
      label: "照合テストの模擬実行",
      detail: "一致・不一致の2例で、照合結果がテストコードの期待値と一致しました。",
    },
    {
      label: "実際の判定コード",
      detail: "同じ入力でモデルと同じ許可・拒否の判定をするかは未確認です。",
    },
  ],
  question: "何が決め手ですか？ 選ぶ前に、自分の言葉で理由を一文にしてみましょう。",
} as const;

export const testFile = "match.test.js";
export const testCommand = `node --test ${testFile}`;
export const registeredValue = "mugi42";
export const matchingTests = [
  { name: "登録した値と同じ", input: "mugi42", expected: true, actual: true },
  { name: "末尾が1文字違う", input: "mugi43", expected: false, actual: false },
] as const;

export const testCode = `import test from 'node:test'
import assert from 'node:assert'
import { match } from './auth.js'
const saved = '${registeredValue}'

${matchingTests.map(({ name, input, expected }) => `test('${name}', () => {
  const ok = match(saved, '${input}')
  assert.strictEqual(ok, ${expected})
})`).join("\n\n")}`;

export const decisions = {
  merge: "マージする",
  hold: "マージを保留する",
} as const;
