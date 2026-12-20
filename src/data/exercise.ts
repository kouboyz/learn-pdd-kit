export const originalRequest = "パスワードが違えば、ログインを拒否する";

export const request = {
  prompt: `PDD Kitを使って、このPRのログイン判定を検証してください。「${originalRequest}」が元の依頼です。あいまいな点は私に質問して、検査する条件を日本語でまとめてください。`,
  reply: "まず、ログイン判定が守るべき条件を一緒に決めましょう。",
} as const;
