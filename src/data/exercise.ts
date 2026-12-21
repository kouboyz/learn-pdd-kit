export const originalRequest = "パスワードが間違っていたら、ログインを拒否する";
export const rejectMismatch = "パスワードが誤っていれば拒否する";

export const request = {
  introduction: "このPRについて、何を確認しましょうか？",
  prompt: [
    "PDD Kitで、", "このPRの", "ログイン判定を", "検証する計画を", "立ててください。",
    "曖昧な点は", "私に質問し、", "守るべき条件と仮定を", "分けてください。",
  ],
  reply: "元の依頼には、パスワードを間違えたときの動作だけが書かれています。",
} as const;

export const intentQuestion = "パスワードが正しければ、必ずログインを許可しますか？";

export const answers = {
  required: {
    label: "必ず許可する",
    change: "追加",
    meaning: "パスワードが正しければ許可する",
  },
  unspecified: {
    label: "一致した場合の動作は指定しない",
    change: "変更なし",
    meaning: "一致したときの動作は未指定",
  },
} as const;

export const assumptions = [
  "対象は登録済みの利用者に限る",
  "外部サービスは正常に動いている",
  "パスワードの照合結果は正しい",
] as const;

export const planning = "PDD Kitの「pdd-plan」は、エージェントが質問であなたの意図を確かめ、検証計画に条件と仮定をまとめるためのスキルです。";
export const reviewPlan = "回答をもとに草案を作りました。条件と仮定を確認してください。";
export const decisionScope = [
  "照合後のログイン判定を検査する",
  "パスワードの照合処理は対象外",
] as const;
