export const review = {
  simulation: "この演習でGitHubへの投稿やマージは行いません。",
  ask: "計画した照合テストを依頼する",
  gap: "違うパスワードを「一致」と返したら、判定はその結果を信じてログインを許可しちゃうよ。loginが受け取るのは照合後の結果だけなんだ。",
  question: "何が決め手ですか？ 選ぶ前に、自分の言葉で理由を一文にしてみましょう。",
} as const;

export const testFile = "tests/matching.rs";
export const testCommand = "cargo test --test matching";
export const registeredValue = "mugi42";
export const matchingTests = [
  { name: "same", input: registeredValue, expected: true, actual: true },
  { name: "last_digit", input: "mugi43", expected: false, actual: false },
] as const;
export const extendedTests = [
  ...matchingTests,
  { name: "capital", input: "Mugi42", expected: false, actual: true },
] as const;

function renderTests(tests: typeof extendedTests | typeof matchingTests) {
  return `mod support;
use support::check;

const SAVED: &str = "${registeredValue}";

${tests.map(({ name, input, expected }) => `#[test]
fn ${name}() {
    assert!(${expected ? "" : "!"}check(SAVED, "${input}"));
}`).join("\n\n")}`;
}

export const testPlans = {
  basic: {
    examples: matchingTests,
    code: renderTests(matchingTests),
    suggestion: "ここまでの2件は、照合後の判定を調べたテストです。次は照合そのものを、計画した2例で試しますか？",
    request: "登録値と同じ場合と、末尾だけ違う場合のテストを書いてください。",
    expectations: "末尾の数字が違えば、不一致のはずです。",
    result: "2例とも期待どおりです。大文字だけ違う入力は試していません。",
    evidence: "基本の2例は合格。大文字だけ違う入力は未確認です。",
  },
  case: {
    examples: extendedTests,
    code: renderTests(extendedTests),
    suggestion: "ここまでの2件は、照合後の判定を調べたテストです。次は照合そのものを、大文字の例も含めた3例で試しますか？",
    request: "基本の2例に、先頭だけ大文字の「Mugi42」も加えてください。",
    expectations: "1文字でも違えば不一致です。先頭だけ大文字の例も加えました。",
    result: "「Mugi42」も一致と判定されました。loginにはtrueが届くので、証明どおりに動いても誤って許可します。",
    evidence: "「mugi42」と「Mugi42」が一致し、loginが誤って許可します。",
  },
} as const;

export const decisions = {
  merge: "マージする",
  hold: "マージを保留する",
} as const;
