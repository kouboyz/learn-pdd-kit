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
      body: "AIが実装してくれた。テストも全部通ってるよ。",
    },
    {
      user: "yui",
      time: "2分前",
      body: "でも、そのテストもAIが書いたんだよね？",
    },
    { user: "sota", time: "たった今", body: "……確かに。" },
  ],
  question: "このPR、マージしていい？",
  description: "ログイン機能を題材に、PDD Kitの使い方を学びます。",
} as const;
