export const introduction = {
  goal: "テストは合格。でも、正しいパスワードで入れる？ AIが書いたRustのログイン判定をPDD Kitで確かめます。",
  steps: [
    { title: "何を守るか決める", description: "エージェントの質問に答え、ログインを許可する条件とテスト範囲を決めます。" },
    { title: "Rustの判定を直す", description: "モデルで見つけた条件の抜けを補い、同じ条件を満たすように関数を1行直します。" },
    { title: "マージするか判断する", description: "検証レポートを読み、変更を取り込むかどうかと、その理由を考えます。" },
  ],
  scope: "モデル検査、Rust関数の証明と単体テストは事前の実行記録です。対話、PRの編集、外部の照合テストは模擬体験です。",
} as const;

export const originalRequest = "パスワードが間違っていたら、ログインを拒否する";
export const rejectMismatch = "パスワードが誤っていれば拒否する";

export const request = {
  introduction: "このPRについて、何を確認しましょうか？",
  prompt: "PDD Kitで、このPRのRust関数「login」を検証する計画を立ててください。曖昧な点は私に質問し、守るべき条件と仮定を分けてください。",
  reply: "パスワードが正しいときの動作は、元の依頼に書かれていません。",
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

export const matchingAssumption = "パスワードの照合結果は正しい";
export const assumptions = [
  "対象は登録済みの利用者に限る",
  "外部サービスは正常に動いている",
  matchingAssumption,
] as const;

export const planning = {
  intent: "意図を確認",
  spec: "検証計画を作成",
  description: "PDD Kitで検証計画を作るためのエージェント向けの作業手順です。",
  definition: "スキルはAIエージェント向けの手順書です。PDD Kitの「pdd-plan」には、検証計画の立て方が書かれています。",
  example: "演習2でエージェントが質問したのは、パスワードが正しいときの動作です。演習3では、回答をもとに条件と仮定を分けて草案にまとめました。",
  simulation: "この演習では手順の一部を再現しています。ブラウザでスキルは実行していません。",
} as const;
export const reviewPlan = "登録値「mugi42」と「mugi43」で照合します。先頭だけ大文字の「Mugi42」も試しますか？";
export const verificationMethods = [
  "モデルで条件の抜けを探す",
  "Verusで判定を証明する",
  "外部の照合をテストする",
] as const;
