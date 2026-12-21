import { matchingAssumption } from "./exercise.ts";

export const review = {
  simulation: "模擬PRです。GitHubへの投稿やマージは行いません。",
  suggestion: "演習3で正しいと仮定した照合処理は未確認です。テストを書きましょうか？",
  ask: "テストコードの作成を依頼する",
  gap: "パスワードが違うのに、照合処理が誤って「一致」と返したら、判定はその結果を信じてログインを許可しちゃうよ。今回のモデル検査では、照合の誤りは見つけられないんだ。",
  request: "パスワードが一致する場合と、1文字違う場合のテストを書いてください。",
  created: `演習3の仮定「${matchingAssumption}」をもとに、2つのテストを書きました。`,
  expectations: "登録した値と同じなら true（一致）、末尾が違えば false（不一致）を期待します。",
  result: "照合は2例とも期待どおりです。",
  compare: "次は同じ照合結果をモデルと実装に渡し、判定を比べます。これが差分テストです。",
  evidence: [
    { label: "モデル検査の記録", detail: "修正後のモデルでは「違えば拒否」「正しければ許可」のどちらにも違反は見つかりませんでした。" },
    { label: "照合テスト（模擬）", detail: "登録した値と同じ入力と、1文字違う入力の2例で、期待どおりの照合結果を確認しました。" },
    { label: "差分テスト（模擬）", detail: "正しいパスワードでも拒否する実装を修正し、再検査では2通りともモデルと同じ判定になりました。" },
    { label: "残る仮定と限界", detail: "外部サービスが正常に動くと仮定しています。すべての入力で実装が正しいことは証明していません。" },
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
