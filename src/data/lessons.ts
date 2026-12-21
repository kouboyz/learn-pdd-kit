export const originLabels = {
  adapted: "公式例をアレンジ",
  original: "独自の題材",
} as const;

export const loginSource = {
  origin: "adapted",
  title: "PDD Kit公式のログイン例",
  url: "https://githubnext.com/projects/pdd-kit/#introducing-pdd-kit",
} as const;

export type Lesson = {
  title: string;
  origin: keyof typeof originLabels;
  description: string;
  icon: "review" | "terminal" | "card";
  format: string;
} & (
  | { path: string; action: string; note: string }
  | { path?: never; action?: never; note: "企画中" }
);

export const loginReview = {
  title: "ログイン判定をレビューする",
  origin: loginSource.origin,
  description: "ログイン機能もテストも、書いたのはAI。テストは通ったけれど、このままマージして大丈夫？",
  icon: "review",
  format: "ブラウザ演習",
  note: "約5分",
  path: "lessons/login/intro/",
  action: "レビューを体験する",
} as const satisfies Lesson;

export const lessons: readonly Lesson[] = [
  loginReview,
  {
    title: "手元でPDD Kitを動かす",
    origin: loginSource.origin,
    description: "ログイン判定のモデルをPCで検査します。3つの設定で、反例が出る条件を探します。",
    icon: "terminal",
    format: "ハンズオン",
    note: "PC向け",
    path: "hands-on/",
    action: "手順を見る",
  },
  {
    title: "カード決済の二重計上を防ぐ",
    origin: "original",
    description: "架空の売上通知がA\u00a0→\u00a0B\u00a0→\u00a0Aの順で届きました。直前の取引IDと比べるだけで、再送に気づけますか？",
    icon: "card",
    format: "応用演習",
    note: "企画中",
  },
];

const examplesBase = "https://github.com/kouboyz/learn-pdd-kit/tree/main/docs/examples";
export const examples = [
  {
    title: "Rust と Verus",
    origin: loginSource.origin,
    description: "ログイン関数の事後条件と実装を確かめる",
    url: `${examplesBase}/rust`,
  },
  {
    title: "TypeScript と Lean",
    origin: loginSource.origin,
    description: "ログイン判定を表すLeanの定義と証明を読む",
    url: `${examplesBase}/typescript`,
  },
] as const;
