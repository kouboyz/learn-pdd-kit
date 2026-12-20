export const originalRequest = "パスワードが違えば、ログインを拒否する";

export const request = {
  prompt: `PDD Kitを使って、このPRのログイン判定を検証してください。「${originalRequest}」が元の依頼です。あいまいな点は私に質問して、検査する条件を日本語でまとめてください。`,
  reply: "まず、ログイン判定が守るべき条件を一緒に決めましょう。",
} as const;

export const intentQuestion = "パスワードが正しければ、必ず許可しますか？";

export const answers = {
  required: {
    label: "必ず許可する",
    meaning: "パスワードが正しければ、ログインを必ず許可します。",
  },
  unspecified: {
    label: "一致した場合の動作は指定しない",
    meaning: "一致したときの動作は未指定です。許可も拒否もできます。必ず拒否するという意味ではありません。",
  },
} as const;
