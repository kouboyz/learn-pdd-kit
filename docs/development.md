# 開発と検証

Node.js 24.20 以上と npm を使用。起動は `npm ci && npm run dev`。ベースパスは `/learn-pdd-kit/`。

教材一覧は [lessons.ts](../src/data/lessons.ts) で管理。公開する教材にはベースパスを除いた `path` とリンクの文言 `action` を指定。企画中は両方とも省略。

教材と検証サンプルの `origin` は題材の出所を示す。[公式の例](examples/README.md#公式資料と今回の検証範囲)をアレンジした場合は `adapted`、独自の題材は `original`。公式ツールやテンプレートの使用だけでは `adapted` にしない。

## 静的サイトをビルドして確認する

```sh
npm run check
npm test
npm run build
npm run test:built
npx playwright install --only-shell chromium
npm run test:browser
```

## アプリのモデル検査

ハンズオンと CI では同じ [PDD Kit 0.0.13 と TLA+ ツール](verification/review.md#初回の導入)を使用。`test:model` は[教材の3つの検査](../tests/login-model.mjs)も再実行します。詳細検証には各コマンドの末尾に `-- --quality` を追加。

| 対象 | 検査 | 計画・根拠 |
| --- | --- | --- |
| [演習の遷移](verification/review.md) | `npm run test:model` | [計画](../plans/lib/review/__plan__.md) · [調査](../research/lib/review/__research__.md) |
| [進捗の保存と復習](verification/progress.md) | `npm run test:progress` | [計画](../plans/lib/progress/__plan__.md) · [調査](../research/lib/progress/__research__.md) |

## PR を公開前に確認する

[CI](../.github/workflows/ci.yml) の `preview-N` を展開し、`learn-pdd-kit/` の親で `python3 -I -m http.server 8000 --bind 127.0.0.1` を実行。[プレビューを開く](http://127.0.0.1:8000/learn-pdd-kit/)

## GitHub Pages

- Pages の配信元は GitHub Actions。`github-pages` 環境は `main` のみ許可し、リポジトリ変数 `PAGES_ENABLED=true` で公開を有効化。
- `main` への push でサイトと両モデルの検証が成功し、対象コミットが最新なら、検証済みの `dist/` をそのまま公開。
- 手動実行は両モデルの詳細検証のみ。PR と手動実行では公開しない。
