export const pullRequest = {
  repository: "pet-store",
  number: 12,
  title: "ログイン判定を修正",
  base: "main",
  head: "fix/login",
  tests: "テスト1件合格",
  author: "sota",
  comments: [
    {
      user: "sota",
      time: "3分前",
      body: "ログイン判定の修正とテストをAIに任せたよ。レビューお願い！",
    },
    {
      user: "yui",
      time: "2分前",
      body: "そのテスト、何を確かめてるの？",
    },
    { user: "sota", time: "たった今", body: "「パスワードが違えばログインを拒否する」の1件だけだね。" },
  ],
  question: "このPR、マージしていい？",
  description: "PDD Kitは、AIエージェントと仕様を決め、動作が仕様に合うか検証するツールです。",
  exercise: "ブラウザで完結する全6ステップです。",
} as const;
