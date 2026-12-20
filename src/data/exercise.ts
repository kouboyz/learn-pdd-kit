export const originalRequest = "パスワードが違えば、ログインを拒否する";

export const request = {
  prompt: `PDD Kitを使って、このPRのログイン判定を検証してください。「${originalRequest}」が元の依頼です。あいまいな点は私に質問して、検査する条件を日本語でまとめてください。`,
  reply: "まず、ログイン判定が守るべき条件を一緒に決めましょう。",
} as const;

export const intentQuestion = "パスワードが正しければ、必ず許可しますか？";

export const answers = {
  required: {
    label: "必ず許可する",
    change: "追加",
    meaning: "パスワードが正しければ、ログインを許可する",
  },
  unspecified: {
    label: "一致した場合の動作は指定しない",
    change: "変更なし",
    meaning: "一致したときの動作は未指定です。許可も拒否もできます。必ず拒否するという意味ではありません。",
  },
} as const;

export const assumptions = [
  "対象は登録済みの利用者に限る",
  "外部サービスは正常に動いている",
  "パスワードの照合結果は正しい",
] as const;

export const decisionScope = "照合結果を受け取って、ログインの許可・拒否を決める判定です。";
export const comparisonMeaning = "入力されたパスワードが登録したものと一致するかを調べる処理です。今回はその結果を信頼し、照合処理自体は検査しません。";
