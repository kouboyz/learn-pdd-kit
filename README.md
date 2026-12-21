# Learn PDD Kit

[GitHub Next の PDD Kit](https://github.com/githubnext/pdd-kit) を学ぶ非公式の日本語教材です。AI が書いたログイン判定をレビューし、プルリクエスト（PR）をマージするか、その理由まで考えます。

**[ブラウザで演習を始める](https://kouboyz.github.io/learn-pdd-kit/lessons/login/intro/)**（約5分） · [教材一覧](https://kouboyz.github.io/learn-pdd-kit/)

全6ステップ。予備知識もインストールも要りません。ブラウザでは事前の検査記録を読み、AI との対話、コード修正、テストを模擬体験します。自分で PDD Kit を動かしたい方は、[PC 向けハンズオン](https://kouboyz.github.io/learn-pdd-kit/hands-on/)から始められます。

![pet-store の模擬PR #12。ログイン判定の修正で既存のテストはすべて合格。このPRをマージしてよいでしょうか。](readme/assets/hero.svg)

## 正しいパスワードなら、ログインできる？

> **sota**　AIが実装してくれた。テストも全部通ってるよ。マージして！<br>
> **yui**　でも、そのテストもAIが書いたんだよね？

元の依頼は「パスワードが間違っていたら、ログインを拒否する」。この一文から、正しいパスワードを入力したときの動作も決まるでしょうか。

[入門演習](https://kouboyz.github.io/learn-pdd-kit/lessons/login/intro/)で「模擬PRを開く」を選ぶと、`pet-store` の PR #12 が表示されます。「ブラウザで演習を始める」を押して、エージェントへの検証依頼を読んでみてください。

![ログインを許可する条件を決め、モデルと実装の判定を比べ、マージするか保留するかを選ぶ流れ](readme/assets/workflow.svg)

PDD Kit は、AI エージェントと仕様を決め、動作が仕様に合うかを確かめるツールです。演習ではログインの仕組みを単純化した「モデル」を使い、**仕様だけを変えた場合**と**判定だけを変えた場合**の検査記録を見比べます。

次に、同じ入力をモデルと実装に渡し、判定の違いを見つけて修正を依頼します。模擬テストの再実行後に「マージする」か「マージを保留する」を選び、最後に検証レポートで、確認できたことと残る仮定を振り返ります。

## 手元で同じモデルを検査する

[ハンズオン](https://kouboyz.github.io/learn-pdd-kit/hands-on/)から `login-model.zip` をダウンロードし、PDD Kit **0.0.13** で3通りの設定を試します。GitHub Copilot CLI、Codex CLI、Claude Code に依頼する方法と、自分でコマンドを実行する方法があります。

対象は macOS・Linux（x64 / arm64）です。AI を使わない場合も、初回はネット接続と GitHub CLI でのサインインが必要です。「初回の準備」で Node.js 24.20 以上、npm、Git、curl などを確認してください。

<details>
<summary>3回の検査結果を比べる（演習の答えを含みます）</summary>

| 設定 | ログイン判定 | 検査する条件 | 記録 |
| --- | --- | --- | --- |
| [01](docs/examples/login/01-weak.cfg) | 全員を拒否 | 違えば拒否 | `PASS` |
| [02](docs/examples/login/02-strong.cfg) | 全員を拒否 | 違えば拒否、正しければ許可 | `COUNTEREXAMPLE` |
| [03](docs/examples/login/03-fixed.cfg) | 一致したときだけ許可 | 02 と同じ | `PASS` |

01 から 02 で、同じ判定に対して検査する条件を1行だけ増やします。

```diff
 INVARIANT RejectMismatch
+INVARIANT AllowMatch
```

02 で見つかる反例は `matches = TRUE, allowed = FALSE`。正しいパスワードでもログインできません。03 では条件を保ったまま判定を直します。

[モデル](docs/examples/login/Login.tla)はパスワードの照合結果が正しいと仮定しています。照合処理や実装全体の正しさは、この検査の対象外です。[再現手順と実行記録](docs/examples/login/README.md)

</details>

**自分の PR で試すときは**、[検証計画の依頼文](https://kouboyz.github.io/learn-pdd-kit/hands-on/#own-pr)に PR 番号かブランチ名を添えて、PDD Kit と連携したエージェントに渡してください。例えば照合処理も変更する PR なら、照合結果を正しいと仮定したままでよいか、計画の段階で確認します。

[Rust と Verus](docs/examples/rust/README.md) · [TypeScript と Lean](docs/examples/typescript/README.md) · [サンプル一覧](docs/examples/README.md)

## 教材の開発と検証

**公開後も開発を続けています。** 2026年12月22日（日本時間）に、[模擬 PR で実装の修正と再検査を体験できるようになりました](https://github.com/kouboyz/learn-pdd-kit/pull/21)。[変更履歴](https://github.com/kouboyz/learn-pdd-kit/commits/main/) · [不具合や感想を送る](https://github.com/kouboyz/learn-pdd-kit/issues)

<details>
<summary>教材サイトをローカルで起動する</summary>

Git、Node.js 24.20 以上、npm を用意します。

```sh
git clone https://github.com/kouboyz/learn-pdd-kit.git
cd learn-pdd-kit
npm ci
npm run dev
```

同じ PC で `http://localhost:4321/learn-pdd-kit/` を開き、「入門演習を始める」が表示されることを確認します。

![GitHub Pages が配信する静的サイト。ブラウザは演習の記録を表示し、ハンズオンではダウンロードしたモデルを手元の PC で検査します。](readme/assets/architecture.svg)

Astro で生成した静的サイトを GitHub Pages で配信します。演習の進捗は、保存が許可されていればブラウザ内に残ります。ハンズオンで PDD Kit を実行するのは、モデルをダウンロードした PC です。

[教材の設計方針](docs/vision.md) · [開発ガイドとテスト手順](docs/development.md)

</details>

教材自体の検証にも PDD Kit を使っています。[CI](https://github.com/kouboyz/learn-pdd-kit/actions/workflows/ci.yml) では[演習の進み方](docs/verification/review.md)と[進捗の保存・復習](docs/verification/progress.md)を有限モデルで検査し、同じ操作を TypeScript の実装でも試して結果を照合します。

例えば「2つの仕様を比べるまでは修正に進めない」というルールを、[検証計画の草案](plans/lib/review/can_fix.md)、[設計の根拠](research/lib/review/can_fix.md)、[TLA+ の仕様](src/lib/Review.model/ReviewSpec.tla)から追えます。

## ライセンス

- **コード**　アプリ、サンプルコード、検査モデルと設定ファイルは [MIT License](LICENSE) です。
- **教材**　模擬対話、設問、解説などの本文は [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) です（[全文](docs/licenses/CC-BY-4.0.txt)）。ソースコード内の教材の文章も含みます。

研修や勉強会で教材を使う際は、次のように出典を示し、変更した場合はその旨も添えてください。

> [Learn PDD Kit](https://kouboyz.github.io/learn-pdd-kit/) © 2026 kouboyz · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

第三者の著作物には、それぞれのライセンスが適用されます。[PDD Kit 由来のコードと出典](docs/examples/rust/README.md#生成したファイルの出典)
