# Glossary

<details>
<summary>Glossary</summary>

Shared vocabulary for humans and agents.

## 演習

**試行**:
依頼を送って回答を選び、最後の判断を振り返るまでの一連の操作。回答を選び直すと前の選択を捨てる。

**弱い仕様と強い仕様**:
弱い仕様は「不一致なら拒否」だけを求める。強い仕様は「一致なら許可」も求める。どちらも外部照合の結果を入力とする。`Answers` はこの2択。`Forecasts` は合格・違反の予想、`Choices` はマージ・保留の最終判断。

**照合テストの範囲**:
`scope` は学習者が選んだ[照合の模擬テスト](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/data/mergeReview.ts#L8-L18)の範囲。一致と数字違いの2例を `basic`、大文字違いの `Mugi42` を加えた3例を `case` とする。[計画を承認する操作](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/review.ts#L66-L68)は順に `confirm`、`addCase`。未選択の間、モデルでは `-` と表す。

**状態**:
`s` は1回の操作の直前の情報。`Blank` は指定された段階以外に何も残っていない状態。`Value` は選択済みの値を要素1個の集合、未選択を空集合として扱う。

**履歴**:
`events` は今の試行で受理した操作の集合。`Record` が更新する。`Compared` はモデルの仕様を切り替えたかを示す。`AfterFix` はモデル修正後に Rust の証明を依頼してから、`AfterRepair` は修正を依頼してから、`AfterRerun` は再検査してからの段階の集合。`AfterReview`、`AfterRequest`、`AfterRun` は順に PR への復帰、照合テストの依頼、模擬実行を終えた段階の集合。

**操作**:
`Inputs` は入力候補の全21種類。`Move` は1操作の結果。`Forward` は現在の段階で受け付ける操作のうち、回答の選び直し以外のもの。

**比較と修正**:
モデルの仕様を比べる `toggle` と、Rust の証明を依頼してモデルと同じ入力で比べる `compare` を区別する。モデルを修正する操作は `fix`、Rust の修正を依頼する操作は `repair`。

**モデル検査の記録**:
`InRecords` は記録を読む段階。`Selection` は比較中の条件や切り替え先が正しいこと。`Ready` は比較済みで、強い仕様が有効で、修正前であること。`Rows` は記録の列、`OffersFix` は修正できるかを表す。

**完了経路**:
`Initial` は最初の依頼。[`Complete`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewClients.tla#L12-L21) は回答・テスト範囲・予想・経路・判断を指定する。`Reaches` で各操作が状態を変え、指定どおりの振り返りに着き、やり直せることを確かめる。

## 検査

**Invariant**:
到達するすべての状態で成り立つべき条件。例は「最初の回答がその試行の回答履歴と一致する」。

**Test**:
具体的な入力に対する期待結果の検査。モデル上の例と、実装を動かして得る結果を区別する。
_Avoid_: SPOT

**Formal spec**:
実装に直接付けた形式契約。今回の TypeScript には付けていない。

**Formal model**:
演習の状態と操作を TLA+ で表したもの。TLC が調べるのはこの有限モデル。

## Relationships

- 1回の試行で比較は繰り返せる。履歴には比較した事実を残し、現在の条件は状態で区別する。
- 予想の当否で操作を制限しない。先にマージを試したことと最後の判断は別に残す。

## Flagged ambiguities

- 「未指定」では一致時の許可と拒否の両方を認める。「確認」は照合テストの模擬結果を読んで判断へ進む `read` の1操作。Rust の再検査後に PR に戻る操作は `review`。
- 「完了できる」は経路が存在するという意味。中断した人が必ず戻るとは仮定しない。

## Trusted Computing Base

**実装からモデルへの翻訳** *(assumed)*:
1人が初期状態から同期的に1操作ずつ送る。欠けた値は `-`、経路は文字列で表す。データの変換や記録の読み取りの正しさを仮定し、差分テストで照合する。 → [Review.tla](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/Review.tla#L1-L78)

**画面との境界** *(assumed)*:
画面が選択範囲に合った模擬結果を示し、ボタンが対応する操作を渡すと仮定する。表示内容、本人の理解や外部サービスはモデルの外にある。 → [表示と操作の受け渡し](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/scripts/review.ts#L82-L139)

</details>
