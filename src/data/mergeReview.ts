export const review = {
  simulation: "模擬PRです。GitHubへの投稿やマージは行いません。",
  ask: "テストコードの作成を依頼する",
  gap: "違うパスワードを「一致」と返したら、判定はその結果を信じてログインを許可しちゃうよ。モデル検査では照合の誤りを見つけられないんだ。",
  compare: "次はモデルと実装に同じ照合結果を渡し、判定を比べます。これが差分テストです。",
  question: "何が決め手ですか？ 選ぶ前に、自分の言葉で理由を一文にしてみましょう。",
} as const;

export const testFile = "match.test.js";
export const testCommand = `node --test ${testFile}`;
export const registeredValue = "mugi42";
export const matchingTests = [
  { name: "登録した値と同じ", input: registeredValue, expected: true, actual: true },
  { name: "末尾が1文字違う", input: "mugi43", expected: false, actual: false },
] as const;
export const extendedTests = [
  ...matchingTests,
  { name: "先頭だけ大文字", input: "Mugi42", expected: false, actual: true },
] as const;

function renderTests(tests: typeof extendedTests | typeof matchingTests) {
  return `import test from 'node:test'
import assert from 'node:assert'
import { match } from './auth.js'
const saved = '${registeredValue}'

${tests.map(({ name, input, expected }) => `test('${name}', () => {
  const ok = match(saved, '${input}')
  assert.strictEqual(ok, ${expected})
})`).join("\n\n")}`;
}

export const testPlans = {
  basic: {
    examples: matchingTests,
    code: renderTests(matchingTests),
    suggestion: "照合結果が正しいかは未確認です。計画した基本の2例をテストしますか？",
    request: "登録値と同じ場合と、末尾だけ違う場合のテストを書いてください。",
    expectations: "末尾の数字が違えば、不一致のはずです。",
    result: "2例とも期待どおりです。大文字だけ違う入力は試していません。",
    evidence: "基本の2例は合格。大文字だけ違う入力は未確認です。",
  },
  case: {
    examples: extendedTests,
    code: renderTests(extendedTests),
    suggestion: "照合結果が正しいかは未確認です。計画どおり、大文字の例も含めて3例をテストしますか？",
    request: "基本の2例に、先頭だけ大文字の「Mugi42」も加えてください。",
    expectations: "1文字でも違えば不一致です。先頭だけ大文字の例も加えました。",
    result: "「Mugi42」を誤って一致と返しました。照合結果が正しいという仮定が崩れました。",
    evidence: "登録値「mugi42」と「Mugi42」を同じとみなしました。",
  },
} as const;

export const decisions = {
  merge: "マージする",
  hold: "マージを保留する",
} as const;
