export const pullRequest = {
  repository: "pet-store",
  number: 12,
  title: "ログイン判定を修正",
  base: "main",
  head: "fix/login",
  tests: "不一致を拒否するテスト 1件合格",
  author: "sota",
  comments: [
    {
      user: "sota",
      time: "3分前",
      body: "AIがRustで書いたログイン判定だよ。テストも通ったし、マージして！",
    },
    {
      user: "yui",
      time: "2分前",
      body: "正しいパスワードなら、ちゃんと入れる？",
    },
    { user: "sota", time: "たった今", body: "そこは試してなかった。" },
  ],
  question: "このPR、マージしていい？",
  description: "PDD Kitは、AIエージェントと仕様を決め、動作が仕様に合うか検証するツールです。",
  exercise: "全6ステップをこのままブラウザで最後まで進められます。",
} as const;
