<h1 align="center">
  <img src="public/book.svg" width="38" height="38" alt="" align="absmiddle">
  Learn PDD Kit
</h1>

<p align="center">
  GitHub Next の <a href="https://github.com/githubnext/pdd-kit">PDD Kit</a> を学ぶ<br>
  非公式の日本語チュートリアル
</p>

<p align="center">
  <a href="https://github.com/githubnext/pdd-kit/releases/tag/0.0.13"><img alt="PDD Kit 0.0.13" src="https://img.shields.io/badge/PDD_Kit-0.0.13-0969da"></a>
  <a href="#クイックスタート"><img alt="Node.js 24.20 以上" src="https://img.shields.io/badge/Node.js-24.20%2B-2e7d32?logo=nodedotjs&amp;logoColor=white"></a><br>
  <a href="LICENSE"><img alt="コードのライセンス MIT" src="https://img.shields.io/badge/Code-MIT-0969da"></a>
  <a href="https://creativecommons.org/licenses/by/4.0/deed.ja"><img alt="教材のライセンス CC BY 4.0" src="https://img.shields.io/badge/Content-CC_BY_4.0-555555"></a>
</p>

<p align="center">
  <a href="#クイックスタート">クイックスタート</a> ·
  <a href="docs/examples/README.md">サンプル</a> ·
  <a href="docs/development.md">開発ガイド</a>
</p>

> **sota**　AIがRustで書いたログイン判定だよ。テストも通ったし、マージして！<br>
> **yui**　正しいパスワードなら、ちゃんと入れる？

**この PR、マージしていい？**　ログイン判定の変更を題材に、PDD Kit に何を依頼し、自分で何を確かめるかを考えます。

## クイックスタート

[ブラウザで入門演習を始める](https://kouboyz.github.io/learn-pdd-kit/lessons/login/intro/) · [教材一覧を見る](https://kouboyz.github.io/learn-pdd-kit/)

最初の演習は約5分。形式手法の予備知識も、PDD Kit のインストールも要りません。

<details>
<summary>手元の PC で教材を起動する</summary>

Git、Node.js 24.20 以上、npm を使います。

```sh
git clone https://github.com/kouboyz/learn-pdd-kit.git
cd learn-pdd-kit
npm ci
npm run dev
```

起動したら、同じ PC のブラウザで `http://localhost:4321/learn-pdd-kit/` を開きます。

</details>

## この教材で体験できること

### ブラウザで模擬 PR をレビューする

[模擬 PR](https://kouboyz.github.io/learn-pdd-kit/lessons/login/) の依頼は「パスワードが間違っていたら、ログインを拒否する」です。正しいパスワードを入力したときの動作も、この一文で決まるでしょうか。

エージェントと条件やテスト範囲を決め、モデルで仕様の抜けを探します。計画した条件を Rust の `login` に書くと、なぜ証明が失敗するのでしょうか。1行直して再検証し、外部の照合処理も試します。選んだ例が検証レポートにどう影響するかを見て、マージするか判断してください。

[モデル検査](docs/examples/login/README.md)と[同じ Rust 関数の証明・単体テスト](docs/examples/rust/replay-0.0.13.md)は PDD Kit 0.0.13 の環境で取得した実行記録です。対話、PR の編集、外部の照合テストはブラウザ上での模擬体験です。

### ハンズオンで同じ検査を試す

教材一覧か演習の振り返り画面から[ハンズオン](https://kouboyz.github.io/learn-pdd-kit/hands-on/)に進み、`login-model.zip` をダウンロードします。手元の PC で PDD Kit 0.0.13 を使い、ログイン判定のモデルを3通りの設定で検査します。

対象は macOS と Linux です。GitHub Copilot CLI、Codex CLI、Claude Code のいずれかに検査を依頼できます。AI を使わずに自分でコマンドを実行する手順もあります。

<details>
<summary>検査例を開く（演習の結果を含みます）</summary>

「パスワードが間違っていたら、ログインを拒否する」だけなら、全員を拒否する判定も検査を通ります。判定はそのままで、モデル検査ツール TLC の設定に「一致すれば許可する」を加えます。

```diff
 INVARIANT RejectMismatch
+INVARIANT AllowMatch
```

今度は `matches = TRUE, allowed = FALSE` が反例になります。正しいパスワードでログインできないケースです。

[3つの設定と検査記録](docs/examples/login/README.md) · [Rust と Verus](docs/examples/rust/README.md) · [TypeScript と Lean](docs/examples/typescript/README.md)

</details>

## 自分の PR に応用する

ハンズオンの最後にある[「自分のPRで試してみよう」](https://kouboyz.github.io/learn-pdd-kit/hands-on/#own-pr)から依頼文をコピーします。自分のリポジトリで PDD Kit と連携したエージェントを開き、PR 番号かブランチ名を添えて検証計画を立ててもらいます。

計画の中で、検査する条件と正しいと仮定した処理を見比べてください。見逃したくない不具合を、その検査で発見できるでしょうか。

たとえば演習では、パスワードの照合結果が正しいと仮定しています。照合処理も変更する PR なら、照合の誤りをどう見つけるかも計画に加えます。

## Learn PDD Kit 自体の検証

<a href="https://github.com/kouboyz/learn-pdd-kit/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/kouboyz/learn-pdd-kit/actions/workflows/ci.yml/badge.svg?branch=main"></a>

この教材の開発にも PDD Kit 0.0.13 を使っています。GitHub Actions では次のルールを検証します。

| 検証対象 | 守りたいルール |
| --- | --- |
| [演習の進み方](docs/verification/review.md) | 2つの仕様を比べるまで、ログイン判定の修正に進めない |
| [進捗の保存と復習](docs/verification/progress.md) | 再開しても仕様を比べた記録が残り、復習しても最初の回答が変わらない |

修正に進める条件は[検証計画](plans/lib/review/can_fix.md)、[設計の根拠](research/lib/review/can_fix.md)、[TLA+ の仕様](src/lib/Review.model/ReviewSpec.tla)で確認できます。計画はまだ草案（`draft`）です。

CI では有限モデルを検査したうえで、モデルと TypeScript の実装で同じ操作を順に試し、結果が一致するかをテストします。実装全体の形式証明は行っていません。

## フィードバックと開発

演習で迷った箇所や、手元で再現できなかった手順は [Issues](https://github.com/kouboyz/learn-pdd-kit/issues) へ。変更を提案する際は、[教材の設計方針](docs/vision.md)と[開発ガイド](docs/development.md)をご覧ください。

## ライセンス

- **コード**　アプリ、サンプルコード、検査モデルと設定ファイルには [MIT License](LICENSE) を適用します。
- **教材**　模擬対話、設問、解説などの本文には [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) を適用します（[全文](docs/licenses/CC-BY-4.0.txt)）。ソースコードに書かれた教材の文章も対象です。

教材を研修や勉強会で使うときは、次のように出典を示し、変更した場合はその旨も添えてください。

> [Learn PDD Kit](https://kouboyz.github.io/learn-pdd-kit/) © 2026 kouboyz · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

第三者の著作物には、それぞれのライセンスが適用されます。[PDD Kit 由来のコードと出典](docs/examples/rust/README.md#生成したファイルの出典)もご覧ください。
