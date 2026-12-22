Status: draft

# 読む記録を選ぶ　visibleRecords Specification

| Author(s) | Tags |
| --- | --- |
| Learn PDD Kit 開発者（草案） | `review`, `TypeScript`, `TLA+` |

# Summary

- **What it does:** 仕様と判定のどちらを変えたかを順に比べられる。
- **Entrypoints:**
  - `visibleRecords`: 現在の段階で参照できる検査記録のキーを教材の順で返す.

[計画一覧](__plan__.md) · [調査記録](../../../research/lib/review/visible_records.md) · [検査方針](../../../research/lib/review/visible_records.md#proof-strategy) · [実行結果](../../../docs/verification/review.md)

```mermaid
flowchart LR
  n00["最初の回答の1件"] --> n01["同じ判定の2件"] --> n02["修正を含む3件"] --> n03["Rust の証明依頼後は0件"]
```

**Caption:** モデル検査の記録は回答に応じて1件から始め、比較後は設定の番号順で読む。Rust の証明記録はこの列に含めない。

対象は単一の演習で初期状態から到達できる状態。外部への送信や保存は含めない。TLC はモデルを検査し、実装との対応はテストで調べる。

## Decisions

- **学習意図**　「元の依頼だけで全員拒否を見逃す理由」と「判定を直す理由」を区別できるようにする。01 は元の依頼だけ、02 は一致時の許可を追加、03 はログイン判定を修正。番号は閲覧順に左右されない。
- **表示の前提**　「必ず許可する」を選ぶと 02 から読む。比較のために条件を外すと 01 と 02 を並べ、02 に戻してから修正する。未指定なら 01 から 02 を加えて修正できる。振り返りで示す「あなたが選んだ仕様」は比較中の条件で上書きしない。
- **記録の読み方**　予想前に結果を見せない。記録を開いたら TLA+ と TLC の役割を補足し、表示した記録に出る判定語だけを解説する。コマンド入力を試す場合もボタンと同じ操作だけを受け付け、検査は実行しない。
- **確認範囲**　返すキーと順序は変えない。番号、反例の説明、判断前の問いはブラウザで別に確認する。人による意図の確認と異なるモデル系統による計画レビューは未完了。

# Entrypoints

## 1. [`visibleRecords`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/review.ts#L42-L47)

- **Description:** 現在の段階で参照できる検査記録のキーを教材の順で返す.

### Formal Model

<details>
<summary>Formal model</summary>

[`ReviewSpec.tla:102-107`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L102-L107)

```tla
\* The record list grows from the original result to both specifications and then the repair.
RecordList ==
    Rows(s) = CASE ~InRecords -> <<>>
                [] "fix" \in events -> <<"unspecified", "required", "fixed">>
                [] Compared -> <<"unspecified", "required">>
                [] OTHER -> <<s.initialIntent>>
```

</details>

### Invariants

<details>
<summary>The record list grows from the original result to both specifications and then the repair.</summary>

```mermaid
flowchart LR
  n00["必須"] --> n01["未指定と必須"] --> n02["未指定と必須と修正済み"]
```

**Caption:** 回答が必須なら最初はその1件だけを示す。比較後は弱い仕様の結果を先に置く。

**Formal model**

[`ReviewSpec.tla:102-107`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L102-L107)

```tla
\* The record list grows from the original result to both specifications and then the repair.
RecordList ==
    Rows(s) = CASE ~InRecords -> <<>>
                [] "fix" \in events -> <<"unspecified", "required", "fixed">>
                [] Compared -> <<"unspecified", "required">>
                [] OTHER -> <<s.initialIntent>>
```

**Tests**

<details>
<summary>Scenario: 比較してから修正の記録を加える</summary>

```gherkin
@test @checked @RecordList
Scenario: 比較してから修正の記録を加える
  Given 必須を選び合格を予想した
  When 条件を外して戻し、修正する
  Then 記録が必須だけの1件から未指定と必須の2件に増え、最後に修正が加わる
```

</details>

<details>
<summary>Scenario: 記録を表示しない段階も照合する</summary>

```gherkin
@differential @passed
Scenario: 記録を表示しない段階も照合する
  Given 依頼直後で回答をまだ選んでいない
  When 実装とモデルで記録を求める
  Then どちらも空の列を返す
```

</details>

</details>

# Glossary

[Glossary](glossary.md)
