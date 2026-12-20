# Learn PDD Kit

**テストはすべて合格。AI が書いたログイン判定を、このままマージしますか？**

[GitHub Next の PDD Kit](https://githubnext.com/projects/pdd-kit/) を使って、仕様の抜けを見つけ、検証結果を読んでマージを判断する練習ができる非公式の日本語教材です。最初の演習は約5分。形式手法の予備知識や PDD Kit のインストールは不要です。

## まずは模擬 PR をレビューする

手元でサイトを開くには、Node.js 24 と npm を用意し、このリポジトリのルートで次のコマンドを実行します。

```sh
npm ci
npm run dev
```

[ローカルのトップ画面](http://localhost:4321/learn-pdd-kit/)を開き、「PDD Kitで検証を始める」を選びます。ポートが異なる場合はターミナルに表示された URL を使ってください。

1. **仕様を決める**　依頼は「パスワードが違えば、ログインを拒否する」。一致した場合に何を求めるか、エージェントとの模擬対話で決めます。
2. **検査結果を予想する**　同じ判定で仕様を変えた場合と、仕様を保って判定を直した場合を見比べます。
3. **PR に戻る**　確認できたことと、まだ仮定していることを分けて、マージか保留を選びます。

ブラウザでの対話とテストは模擬体験です。モデル検査の画面には、事前に PDD Kit から TLC を実行した記録が表示されます。実際の GitHub への送信やマージはありません。

進捗は同じブラウザの `localStorage` に1件保存されます。トップから途中の場面を再開でき、完了後は自分の選択を振り返れます。端末間の同期はありません。

## 手元で PDD Kit を動かす

振り返り画面の「手元でPDD Kitを試す」から、[ハンズオン](http://localhost:4321/learn-pdd-kit/hands-on/)に進みます。スマートフォンからは URL をコピーして PC で開けます。

1. macOS または Linux で `login-model.zip` を空のフォルダーに展開し、画面の「初回の準備」に沿って PDD Kit 0.0.12 と検査ツールを用意します。
2. GitHub Copilot CLI、Codex CLI、Claude Code のいずれかに依頼します。「AIを使わずに実行」を選ぶと、同じ検査をコマンドで試せます。
3. 3つの設定を順に検査し、[事前の記録](docs/examples/login/README.md)と見比べます。反例（`COUNTEREXAMPLE`）が出たら、どの入力がどの条件に違反したかを記録して次へ進みます。`ERROR` や `UNCHECKED` なら、いったん止めて原因を確認してください。

最後に「自分のPRで試してみよう」で、自分の変更について仕様の抜けを質問してもらい、検証計画を依頼する文面をコピーできます。

検査は PC 上で行います。サイトに認証情報や検査結果を送る必要はありません。実装の証明に興味がある方には、[同じ判定を Rust と TypeScript で検証した例](docs/examples/README.md)もあります。

## このアプリの開発で PDD Kit をどう使ったか

演習の最初に「必ず許可する」を選んだ人が、そのまま修正に進めると、仕様を変えたときの違いを見逃してしまいます。そこで、**両方の仕様を比較してから修正に進む**という条件を設けました。

| 知りたいこと | 読むところ |
| --- | --- |
| いつ修正を許すか | [検証計画](plans/lib/review/can_fix.md) |
| なぜ現在の回答だけでは判断できないか | [調査記録](research/lib/review/can_fix.md) |
| 何を検査し、実装とどう照合したか | [TLA+ の仕様](src/lib/Review.model/ReviewSpec.tla) · [演習の検証結果](docs/verification/review.md) |
| 途中で閉じて再開しても比較した事実が残るか | [進捗の保存と復習](docs/verification/progress.md) |

CI では PDD Kit 0.0.13 で演習と進捗保存の有限モデルを検査し、操作列を TypeScript で再生して照合します。TypeScript 実装全体の形式証明は行っていません。[検証計画](plans/__plan__.md)はレビュー完了前の草案（`draft`）です。

[教材の設計方針](docs/vision.md) · [開発・テスト・公開の手順](docs/development.md) · [PDD Kit 公式リポジトリ](https://github.com/githubnext/pdd-kit)
