export type Lesson = {
  title: string;
  description: readonly string[];
  icon: "review" | "terminal" | "card";
  format: string;
} & (
  | { path: string; action: string; note: string }
  | { path?: never; action?: never; note: "企画中" }
);

export const loginReview = {
  title: "ログイン判定をレビューする",
  description: [
    "テストはすべて合格。", "マージしてもいい？",
    "仕様を", "1行変えて、", "検査結果を見比べます。",
  ],
  icon: "review",
  format: "ブラウザ演習",
  note: "約5分",
  path: "lessons/login/",
  action: "演習を開く",
} as const satisfies Lesson;

export const lessons: readonly Lesson[] = [
  loginReview,
  {
    title: "手元でPDD Kitを動かす",
    description: [
      "ログイン判定のモデルを", "PCで検査します。",
      "3つの設定で、", "反例が出る条件を探します。",
    ],
    icon: "terminal",
    format: "ハンズオン",
    note: "PC向け",
    path: "hands-on/",
    action: "手順を見る",
  },
  {
    title: "カード決済の二重計上を防ぐ",
    description: [
      "架空の売上通知が", "A\u00a0→\u00a0B\u00a0→\u00a0Aの順で", "届きました。",
      "直前の取引IDと", "比べるだけで、", "再送に気づけますか？",
    ],
    icon: "card",
    format: "応用演習",
    note: "企画中",
  },
];

const examplesBase = "https://github.com/kouboyz/learn-pdd-kit/tree/main/docs/examples";
export const examples = [
  { title: "Rust と Verus", description: "ログイン関数の事後条件と実装を確かめる", url: `${examplesBase}/rust` },
  { title: "TypeScript と Lean", description: "TypeScript から生成した定義と証明を読む", url: `${examplesBase}/typescript` },
];
