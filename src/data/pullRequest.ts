export const pullRequest = {
  repository: "pet-store",
  number: 12,
  title: "ログイン判定を修正",
  base: "main",
  head: "fix/login",
  tests: "既存のテストはすべて合格",
  author: "sota",
  comments: [
    {
      user: "sota",
      time: "3分前",
      body: "AIが実装してくれた。テストも全部通ってるよ。マージして！",
    },
    {
      user: "yui",
      time: "2分前",
      body: "でも、そのテストもAIが書いたんだよね？",
    },
    { user: "sota", time: "たった今", body: "……確かに。" },
  ],
  question: "このPR、マージしていい？",
  description: "PDD Kitは、AIエージェントと仕様を決め、動作が仕様に合うか検証するツールです。",
  exercise: ["全6ステップを", "このままブラウザで", "最後まで進められます。"],
} as const;
