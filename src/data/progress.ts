export const progressMessages = {
  ready: "",
  invalid: "保存データを復元できませんでした。演習を始めると、新しい進捗で上書きします。",
  unavailable: "このブラウザの保存データを読み込めません。演習は続けられますが、今回の進捗は保存されません。",
  unsaved: "進捗を保存できませんでした。演習は続けられますが、ページを離れると未保存の回答が失われます。",
  conflict: "別のタブで進捗が変わりました。ページを再読み込みして最新の記録を開いてください。",
  resetFailed: "保存に失敗したため、やり直しを中止しました。ページを離れると未保存の回答が失われます。",
} as const;

export const confirmRestart = "この演習の記録を消して、最初からやり直しますか？";
export const confirmReconsider = "これまでの回答を消して、最初の質問に戻りますか？";
export const confirmLocalRestart = "この画面の回答だけを消して、やり直しますか？以前の保存記録は変更できません。";
