<h1 align="center">
  <img src="public/book.svg" width="38" height="38" alt="" align="absmiddle">
  Learn PDD Kit
</h1>

<p align="center">
  GitHub Next の <a href="https://github.com/githubnext/pdd-kit">PDD Kit</a> を学ぶ<br>
  非公式の日本語チュートリアル
</p>

<p align="center">
  <a href="https://github.com/kouboyz/learn-pdd-kit/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/kouboyz/learn-pdd-kit/actions/workflows/ci.yml/badge.svg?branch=main"></a>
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

## 演習とハンズオン

- **ブラウザでレビュー**　仕様を決め、検査結果を予想し、マージか保留かを判断します。対話とテストは模擬体験で、モデル検査は事前の記録です。進捗はブラウザに保存されます。
- **PC でハンズオン**　同じログイン判定を PDD Kit 0.0.12 で検査します。macOS・Linux で GitHub Copilot CLI、Codex CLI、Claude Code を使えます。AI を使わずにコマンドだけでも試せます。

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

## アプリ開発での活用例

「両方の仕様を比較するまで修正に進めない」という演習のルールを、[検証計画](plans/lib/review/can_fix.md)・[設計の根拠](research/lib/review/can_fix.md)・[TLA+ の仕様](src/lib/Review.model/ReviewSpec.tla)からたどれます。

CI では PDD Kit 0.0.13 で[演習の遷移](docs/verification/review.md)と[進捗の保存・復元](docs/verification/progress.md)のモデルを検査し、同じ操作列を TypeScript で再生して照合します。実装全体の形式証明は行っていません。計画は `draft` です。

## フィードバックと開発

演習で迷った箇所や、手元で再現できなかった手順は [Issues](https://github.com/kouboyz/learn-pdd-kit/issues) へ。変更を提案する際は、[教材の設計方針](docs/vision.md)と[開発ガイド](docs/development.md)をご覧ください。
