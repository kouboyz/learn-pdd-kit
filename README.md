<h1 align="center">
  <img src="public/book.svg" width="38" height="38" alt="" align="absmiddle">
  Learn PDD Kit
</h1>

<p align="center">
  GitHub Next の <a href="https://github.com/githubnext/pdd-kit">PDD Kit</a> を学ぶ<br>
  非公式の日本語チュートリアル
</p>

<p align="center">
  <a href="#この教材で体験できること"><img alt="ハンズオン用 PDD Kit 0.0.12" src="https://img.shields.io/badge/PDD_Kit-Hands--on_0.0.12-0969da"></a>
  <a href="#learn-pdd-kit-自体の検証"><img alt="CI 用 PDD Kit 0.0.13" src="https://img.shields.io/badge/PDD_Kit-CI_0.0.13-8250df"></a>
</p>

<p align="center">
  <a href="#クイックスタート">クイックスタート</a> ·
  <a href="docs/examples/README.md">サンプル</a> ·
  <a href="docs/development.md">開発ガイド</a>
</p>

> **sota**　AIが実装してくれた。テストも全部通ってるよ。<br>
> **yui**　でも、そのテストもAIが書いたんだよね？

**この PR、マージしていい？**　ログイン判定の変更を題材に、PDD Kit に何を依頼し、自分で何を確かめるかを考えます。

## クイックスタート

最初の演習は約5分。形式手法の予備知識は要りません。Node.js 24.20 以上と npm だけで始められます。

```sh
git clone https://github.com/kouboyz/learn-pdd-kit.git
cd learn-pdd-kit
npm ci
npm run dev
```

ローカルで開く　[模擬 PR](http://localhost:4321/learn-pdd-kit/) · [ハンズオン](http://localhost:4321/learn-pdd-kit/hands-on/)

## この教材で体験できること

1. **ブラウザで模擬 PR をレビューする**　エージェントとの模擬対話でログインの条件を決めます。自分の予想と事前のモデル検査記録を比べ、模擬テストの結果も踏まえて、マージか保留かを判断します。
2. **自分の PC で検査を再現する**　振り返り画面からハンズオンに進み、`login-model.zip` をダウンロードします。記録の取得時と同じ **PDD Kit 0.0.12** で、ログイン判定のモデルを3通りの設定で検査します。

ハンズオンは macOS・Linux 向けです。GitHub Copilot CLI、Codex CLI、Claude Code を使う方法と、AI を使わずコマンドで進める方法を選べます。

<details>
<summary>検査例を開く（演習の結果を含みます）</summary>

「パスワードが違えば拒否する」だけなら、全員を拒否する判定も検査を通ります。判定を変えずに、TLC の設定に「一致すれば許可する」を加えます。

```diff
 INVARIANT RejectMismatch
+INVARIANT AllowMatch
```

今度は `matches = TRUE, allowed = FALSE` が反例になります。正しいパスワードでログインできないケースです。

[3つの設定と検査記録](docs/examples/login/README.md) · [Rust と Verus](docs/examples/rust/README.md) · [TypeScript と Lean](docs/examples/typescript/README.md)

</details>

## 自分の PR に応用する

ハンズオンの最後にある[「自分のPRで試してみよう」](http://localhost:4321/learn-pdd-kit/hands-on/#own-pr)から依頼文をコピーします。自分のリポジトリで、PR 番号かブランチ名を添えて、PDD Kit と連携したエージェントに検証計画を依頼します。

返ってきた計画を読むときの問いは二つです。

- 守るべき条件と、正しいと仮定した処理を区別できているか？
- 見逃したくない不具合があったら、この検査で気づけるか？

## Learn PDD Kit 自体の検証

<a href="https://github.com/kouboyz/learn-pdd-kit/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/kouboyz/learn-pdd-kit/actions/workflows/ci.yml/badge.svg?branch=main"></a>

このリポジトリの CI では **PDD Kit 0.0.13** を使い、教材アプリの動作を検証しています。

| 検証対象 | 守りたいルール |
| --- | --- |
| [演習の進み方](docs/verification/review.md) | 両方の仕様を比較するまで修正に進めない |
| [進捗の保存と復習](docs/verification/progress.md) | 再開しても比較した事実が残り、復習で元の回答が変わらない |

演習のルールは[検証計画](plans/lib/review/can_fix.md)・[設計の根拠](research/lib/review/can_fix.md)・[TLA+ の仕様](src/lib/Review.model/ReviewSpec.tla)からたどれます。計画は `draft` です。

CI の対象は有限モデルの検査と、同じ操作列を TypeScript で再生する照合テストです。実装全体の形式証明は行っていません。

## フィードバックと開発

演習で迷った箇所や、手元で再現できなかった手順は [Issues](https://github.com/kouboyz/learn-pdd-kit/issues) へ。変更を提案する際は、[教材の設計方針](docs/vision.md)と[開発ガイド](docs/development.md)をご覧ください。
