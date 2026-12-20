# 開発と公開の手順

[学習の流れ](../README.md) · [設計方針](vision.md) · [演習の検証](verification/review.md) · [進捗の検証](verification/progress.md)

## ローカルで起動する

Node.js 24 と npm を用意し、リポジトリのルートで次のコマンドを実行します。動作確認には Node.js 24.21.0 と npm 11.19.0 を使いました。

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
npx playwright install --only-shell chromium
npm run test:browser
npm run preview
```

`npm run check` で型を確認し、`npm test` で教材の記録と演習の分岐・選び直し・再挑戦を検査します。`npm run build` で静的ファイルを `dist/` に生成します。`npm run test:built` で画面間のリンク、依頼文、事前の検査記録、ZIPの内容も確認します。プレビューも起動時に表示されたポートの `/learn-pdd-kit/` で確認できます。

ブラウザの導入は初回と Playwright の更新時に行います。CI の Ubuntu では `--with-deps` も指定します。`npm run test:browser` は Chromium で幅 1,440px と 390px の画面を開き、進捗の復元、復習、やり直し、保存失敗や別タブからの変更、ハンズオンの CLI の切り替えとコピーを検査します。

## アプリのモデルを手元で検査する

[初回の導入手順](verification/review.md#初回の導入)で [PDD Kit 0.0.13](https://github.com/githubnext/pdd-kit/releases/tag/0.0.13) と TLA+ ツールを用意します。相対シンボリックリンクを保ったリポジトリのルートで、`npm ci` の後に実行してください。TLC には Java のローカル待受が必要です。

```sh
pdd-kit --version
pdd-kit tool tla ready
npm run test:model
npm run test:progress
```

| 検査 | 調べること |
| --- | --- |
| [Review](verification/review.md) | 仕様を比較してから判定を修正するか、照合例を読んでから最終判断に進むか |
| [Progress](verification/progress.md) | 中断前と同じ場面に戻れるか、保存失敗や別タブのやり直しで前の記録を壊さないか |

それぞれ TLC で有限モデルと具体例を検査し、一時コピーに故障を入れて想定した反例が出ることを確認します。さらに操作列を実際の TypeScript 関数で再生し、モデルと照合します。実装全体の形式証明や計画の承認は行いません。計画は `draft` です。

詳細検証では通常の検査に加え、仕様とモデルに自動で変更を加えて検出力を調べ、計画段階の品質を判定します。ログと JSON の保存先は各実行の冒頭の `Reports` に表示されます。

```sh
npm run test:model -- --quality
npm run test:progress -- --quality
```

## GitHub Actions での継続的検証

[CI](../.github/workflows/ci.yml) は Ubuntu 24.04 と Node.js 24.21.0 で動作します。各検証ジョブで `npm ci` を実行します。

| 契機 | 検証ジョブ | 成果物と公開 |
| --- | --- | --- |
| PR の作成・再開・コミットの更新 | `site`、`PDD (Review)`、`PDD (Progress)` | プレビューと検証記録を保存。公開なし |
| `main` への push | 同じ3件 | 設定済みの場合のみ、3件すべての成功後に `deploy` |
| 手動実行（`workflow_dispatch`） | 両方の PDD ジョブを `--quality` 付きで実行 | 詳細な検証記録を保存。公開なし |

`site` は型検査、単体テスト、静的ビルド、ビルド後の検査、ブラウザテストを順に実行します。両方の PDD ジョブは独立して動き、一方が失敗しても他方の検査は続きます。[CI の導入スクリプト](../.github/scripts/install-pdd.sh)は CLI と[公式で指定された Java と TLC](https://github.com/githubnext/pdd-kit/blob/0.0.13/packages/core/src/backends/verifier-pins.ts) の公開配布物を SHA-256 で照合します。AI サービスの契約や個人アクセストークンは不要です。

### 検証結果を読む

[手動実行](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)はワークフローが既定ブランチに入った後、書き込み権限のある人が **Actions → CI → Run workflow** で対象ブランチを選びます。

実行の **Summary** で各モデルの状態数、故障注入で得た反例の件数、TypeScript との不一致を確認します。詳細検証では変異の検出数・判定不能数と品質判定も確認できます。依存関係の導入や検査コマンドの出力は、各ジョブの該当ステップで読めます。失敗時もその時点までの検査記録を保存します。

**Artifacts** の `pdd-Review-N`、`pdd-Progress-N` に要約（`summary.md`）、TLC の出力、故障注入の反例（`negative.log`）、照合結果（`diff.json`）が入ります。詳細検証では `spec.json`、`model.json`、`gate.json` も確認してください。以下のプレビューを含め、`N` は実行の試行番号（初回は `1`）、保持期間は7日です。

### PR を公開前に確認する

1. PR の Checks から `site` の実行を開き、Summary のリンクか [Artifacts](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts) から `preview-N` をダウンロードします。
2. ZIP を空のフォルダーに展開し、`learn-pdd-kit` の親フォルダーで `python3 -I -m http.server 8000 --bind 127.0.0.1` を実行します。ポートが使用中なら、コマンドと次の URL の `8000` を同じ空きポートに変更してください。
3. [トップ](http://127.0.0.1:8000/learn-pdd-kit/)から演習、復習、ハンズオンの ZIP までを確認します。終了は Ctrl+C です。

プレビューには PR の JavaScript も含まれます。変更内容を確認してから開き、必要に応じて新しいブラウザープロファイルを使ってください。

## GitHub Pages の設定と公開手順

**公開は初期設定で無効です。** このプロジェクトでは、リポジトリを非公開にしていても、Pages に配信するサイトはインターネットから閲覧できます。[GitHub の公開条件](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)と配信する `dist/` の内容を確認してから、管理者が設定してください。リポジトリ自体の公開範囲を変える場合は、コミットの履歴や過去の PR も確認してください。

1. **Settings → Actions → General** で GitHub 公式の Actions を許可します。既定の権限は読み取りに保ちます。検証は `contents: read` のみで、`deploy` だけが追加で `pages: write` と `id-token: write` を使います。
2. マージ前にも成功を必須にする場合は、[main の保護ルール](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)で PR を要求し、必須チェックに `site`、`PDD (Review)`、`PDD (Progress)` を指定します。
3. **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選びます。[Environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) で `github-pages` を作成または編集し、**Deployment branches and tags** を **Selected branches and tags** にして、ブランチ `main` だけを許可します。
4. 公開の準備ができたら **Settings → Secrets and variables → Actions → Variables** で[リポジトリ変数](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables) `PAGES_ENABLED` を `true` にします。変数を設定するだけでは実行されません。手動の **Run workflow** はモデルの詳細検証専用です。
5. 次の `main` への push で全必須検証が成功すると、`deploy` が `main` の先端と検証したコミットの一致を確認し、`site` が保存した同じ `dist/` を再ビルドせずに[公開](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)します。公開後は [Astro の設定](../astro.config.mjs) に対応する `https://kouboyz.github.io/learn-pdd-kit/` で各ページと ZIP のリンクを確認してください。

### 障害時の復旧

| 状況 | 対応 |
| --- | --- |
| 検証が失敗 | Summary と失敗したステップのログを確認します。通常モデルの反例や照合の不一致は手元で再現し、修正を PR に追加します。配布元の一時障害なら復旧後に [Re-run failed jobs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs) を実行します。 |
| 公開がスキップされた、または失敗した | イベント、3件の結果、変数、Pages の Source、環境の許可ブランチ、権限を確認します。公開は直列に実行します。待機中に `main` が進んだ場合、古いコミットの公開を止めるため `deploy` が失敗します。最新の `main` の実行を確認してください。 |
| Pages 用の `github-pages-N` がない、または期限切れ | 保持は1日です。最新の `main` の push 実行で **Re-run all jobs** を選び、ビルドと全検証からやり直します。PR のプレビューも対象 PR の全ジョブ再実行で作り直せます。 |
| 公開済みの内容に問題がある | 問題の変更を取り消す PR で全検証を通し、`main` への反映後に再公開します。緊急時は変数を無効にし、進行中の公開を確認して Pages 設定から [Unpublish site](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site) を選びます。変数の変更だけでは配信中のサイトは停止しません。 |
