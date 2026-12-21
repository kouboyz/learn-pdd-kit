export const originalRequest = "パスワードが違えば、ログインを拒否する";

export const request = {
  prompt: [
    "PDD Kitを使って、", "このPRのログイン判定の", "検証計画を作ってください。",
    "曖昧な点は私に質問し、", "守るべき条件と仮定を", "分けてください。",
  ],
  reply: ["元の依頼には、", "パスワードが違う場合の", "動作だけが書かれています。"],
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
    meaning: "一致したときの動作は未指定です。許可も拒否もできます。",
  },
} as const;

export const assumptions = [
  "対象は登録済みの利用者に限る",
  "外部サービスは正常に動いている",
  "パスワードの照合結果は正しい",
] as const;

export const planning = [
  "PDD Kitの「pdd-plan」は、",
  "エージェントが質問で", "あなたの意図を確かめ、",
  "検証計画を作るためのスキルです。",
];
export const reviewPlan = [
  "守る条件に抜けはありませんか？ ", "照合結果を正しいと仮定して", "よいかも考えましょう。",
];
export const decisionScope = "パスワードの照合結果をもとに、ログインの許可・拒否を決めます。";
export const comparisonMeaning = "入力されたパスワードが登録したものと一致するかを調べる処理です。今回はその結果を信頼し、照合処理自体は検査しません。";
