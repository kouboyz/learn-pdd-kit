# Learn PDD Kit

[GitHub Next の PDD Kit](https://github.com/githubnext/pdd-kit) を実際に使い、AI が書いたコードをどう検証するか学ぶための非公式の日本語教材です。

## 最初の演習

テストに合格したログイン機能のプルリクエストが届きました。マージする前に、何を確かめますか？

「パスワードが違えば拒否する」という依頼から出発し、PDD Kit と一緒に仕様を決め、証明とテストで確認できた範囲を読み解きます。

Phase 1 では、模擬 PR の会話とマージ前の問いをトップ画面に表示します。「既存のテストはすべて合格」はシナリオ上の設定です。「PDD Kit で検証を始める」を押すと「次の演習は準備中です」と表示されます。PDD Kit のインストールや実行は不要です。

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
npm run build
npm run preview
```

`npm run check` で型を確認し、`npm run build` で静的ファイルを `dist/` に生成します。プレビューも起動時に表示されたポートの `/learn-pdd-kit/` で確認できます。

公開先のドメインとパスは [astro.config.mjs](astro.config.mjs) の `site` と `base` に設定しています。
