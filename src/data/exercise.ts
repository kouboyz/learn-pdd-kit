export const originalRequest = "パスワードが間違っていたら、ログインを拒否する";

export const request = {
  introduction: ["このPRについて、", "何を確認しましょうか？"],
  prompt: [
    "PDD Kitで、", "このPRのログイン判定を", "検証する計画を立ててください。",
    "曖昧な点は私に質問し、", "守るべき条件と仮定を", "分けてください。",
  ],
  reply: ["元の依頼には、", "パスワードを間違えたときの", "動作だけが書かれています。"],
} as const;

export const intentQuestion = "パスワードが正しければ、必ずログインを許可しますか？";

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
  "検証計画に条件と仮定を", "まとめるためのスキルです。",
];
export const reviewPlan = [
  "回答をもとに草案を作りました。", "条件と仮定を確認してください。",
];
export const decisionScope = [
  "パスワードの照合結果をもとに、", "ログインの可否を決めます。",
  "照合処理自体は検査しません。",
];
