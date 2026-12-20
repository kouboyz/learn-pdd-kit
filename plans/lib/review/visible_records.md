Status: draft

# 読む記録を選ぶ　visibleRecords Specification

| Author(s) | Tags |
| --- | --- |
| Learn PDD Kit 開発者（草案） | `review`, `TypeScript`, `TLA+` |

# Summary

- **What it does:** 仕様と判定のどちらを変えたかを順に比べられる。
- **Entrypoints:**
  - `visibleRecords`: 現在の段階で参照できる検査記録のキーを教材の順で返す.

[計画一覧](__plan__.md) · [調査記録](../../../research/lib/review/visible_records.md) · [検査方針](../../../research/lib/review/visible_records.md#proof-strategy) · [実行結果](../../../docs/phase4a/README.md)

```mermaid
flowchart LR
  n00["最初の回答の1件"] --> n01["同じ判定の2件"] --> n02["修正を含む3件"] --> n03["PRで0件"]
```

**Caption:** 比較後は回答順にかかわらず、弱い仕様、強い仕様、修正の順に読む。

対象は単一の演習で初期状態から到達できる状態。外部への送信や保存は含めない。TLC はモデルを検査し、実装との対応はテストで調べる。

## Decisions

- **教材からの解釈**　記録の順は比較表の順とする。記録の内容やブラウザの表示は別に確認する。
- **確認待ち**　この解釈で進める。人による意図の確認と異なるモデル系統によるレビューは未完了。

# Entrypoints

## 1. [`visibleRecords`](https://github.com/kouboyz/learn-pdd-kit/blob/3c0ee623ff390da6ba393f0d7286526a90abf816/src/lib/review.ts#L36-L41)

- **Description:** 現在の段階で参照できる検査記録のキーを教材の順で返す.

### Formal Model

<details>
<summary>Formal model</summary>

[`ReviewSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/644fea9c08b297fb332446e4391c1226ae3eb886/src/lib/Review.model/ReviewSpec.tla#L87-L92)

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

[`ReviewSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/644fea9c08b297fb332446e4391c1226ae3eb886/src/lib/Review.model/ReviewSpec.tla#L87-L92)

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
