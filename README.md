# Learn PDD Kit

[GitHub Next の PDD Kit](https://github.com/githubnext/pdd-kit) を使うエージェントに何を依頼し、人が何を判断するかを学ぶ非公式の日本語教材です。

## 最初の演習

テストに合格したログイン機能のプルリクエストが届きました。マージする前に、何を確かめますか？

Phase 2 では、ブラウザで pet-store の模擬 PR #12 をレビューします。所要時間は約5分です。形式手法の予備知識や PDD Kit のインストールは不要です。

1. トップの「PDD Kitで検証を始める」から「パスワードが違えば、ログインを拒否する」という依頼を読み、模擬対話で条件を決めます。
2. 仕様の差分と仮定を確認し、検査結果を予想します。仕様だけを変えた記録と、判定だけを変えた記録を読み比べます。
3. 模擬 PR に戻り、照合テストを追加で依頼します。結果を読んでマージを再判断し、理由を自分の言葉で考えます。

進捗はこのブラウザの `localStorage` に1件だけ自動保存します。トップの「続きから再開する」で中断した場面に戻れます。完了後は「演習を振り返る」から、最初に選んだ仕様や予想、3件のモデル検査結果、最後の判断を読み直せます。復習中に記録は変わりません。

「最初からやり直す」を確認すると前の記録が消えます。演習途中で「最初の回答からやり直す」を選ぶと、依頼を送った後の質問に戻ります。保存できない場合は画面にお知らせします。ページを離れると、保存できなかった回答は失われます。端末間の同期はありません。

## 模擬体験と検査記録の区別

エージェントとの対話、既存のテストの合格、追加の照合テストは教材上のシナリオです。GitHub への送信やマージは行いません。

3件の記録は、試作時に [PDD Kit 0.0.12](https://github.com/githubnext/pdd-kit/releases/tag/0.0.12) 経由で TLC を使い、TLA+ の有限モデルを調べた[事前のモデル検査結果の要約](docs/vision.md#2-反例を読みどこを直すか決める)です。登録済みの利用者に限り、外部サービスが正常で、照合結果が正しいと仮定して、ログインの許可・拒否を検査しました。ブラウザでは検査を実行しません。Rust 実装の証明や `pdd-prove` 全工程の結果は含みません。CI での再確認は今後の提案です。

## 手元でモデルを検査する

振り返り画面の「手元でPDD Kitを試す」から、同じログイン判定のハンズオンに進めます。ローカルでは [ハンズオンを直接開く](http://localhost:4321/learn-pdd-kit/hands-on/) こともできます。

1. PCで `login-model.zip` を空の専用フォルダーに展開し、`Login.tla` と3つの設定ファイルだけがある場所でターミナルを開きます。JavaとTLCの初回取得前に、GitHub CLIの認証を `gh auth status --hostname github.com` で確認します。
2. GitHub Copilot CLI、Codex CLI、Claude Code から選んで依頼文を貼り付けます。AIを使わずに PDD Kit のコマンドを1つずつ実行する手順もあります。出力の先頭が `COUNTEREXAMPLE` なら反例を記録して次へ進み、`ERROR` や `UNCHECKED` なら止めて原因を確認します。
3. 隣り合う `.cfg` ファイルで変わった1行を探し、手元の結果と合わせて仕様と判定のどちらを変更したか説明します。最後に[事前の記録](docs/phase3/model/README.md)と見比べます。

導入手順は macOS・Linux 向けです。検査は手元のPCで行います。サイトは検査結果や認証情報を受け取りません。ZIPはビルド時に [モデルと設定](docs/phase3/model/) から生成します。モデル検査の範囲と、実装の証明については[技術検証レポート](docs/phase3/README.md)を参照してください。

## ローカルで起動する

Node.js と npm を用意し、リポジトリのルートで次のコマンドを実行します。動作確認には Node.js 24.21.0 と npm 11.19.0 を使いました。

```sh
npm ci
npm run dev
```

ブラウザで [http://localhost:4321/learn-pdd-kit/](http://localhost:4321/learn-pdd-kit/) を開きます。ポートが使用中の場合は、ターミナルに表示されたポート番号に読み替えてください。

## 静的サイトをビルドして確認する

```sh
npm run check
npm test
npm run build
npm run test:built
npm run preview
```

`npm run check` で型を確認し、`npm test` で教材の記録と演習の分岐・選び直し・再挑戦を検査します。`npm run build` で静的ファイルを `dist/` に生成します。`npm run test:built` で画面間のリンク、依頼文、事前の検査記録、ZIPの内容も確認します。プレビューも起動時に表示されたポートの `/learn-pdd-kit/` で確認できます。

公開先のドメインとパスは [astro.config.mjs](astro.config.mjs) の `site` と `base` に設定しています。

ビルド後に `npm run test:browser` を実行すると、Playwright がローカルプレビューを起動します。Chromium で進捗の復元、復習、やり直し、保存失敗や別タブからの変更、ハンズオンの CLI の切り替えとコピーを検査します。初回は `npx playwright install --only-shell chromium` で検査用ブラウザを用意してください。

## 開発者向け　演習の状態遷移を検査する

演習自体の「比較前に修正できない」「確認前に最終判断できない」といった条件を TLA+ で調べます。[Phase 4-A の検証記録と再現手順](docs/phase4a/README.md)に沿って PDD Kit を用意し、`npm run test:model` を実行してください。サイトのビルドと通常のテストには PDD Kit は不要です。

保存と復元を含む検査は `npm run test:progress` で実行します。故障を入れた一時モデルでの反例、実装との照合方法と保証範囲は[Phase 4-B の検証記録](docs/phase4b/README.md)で確認できます。
