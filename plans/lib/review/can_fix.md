Status: draft

# 修正できる時点を決める　canFix Specification

| Author(s) | Tags |
| --- | --- |
| Learn PDD Kit 開発者（草案） | `review`, `TypeScript`, `TLA+` |

# Summary

- **What it does:** 仕様を比較してから、モデルの判定だけを変えられるようにする。
- **Entrypoints:**
  - `canFix`: 両仕様の比較後、両条件が有効で未修正の場合だけ真を返す.

[計画一覧](__plan__.md) · [調査記録](../../../research/lib/review/can_fix.md) · [検査方針](../../../research/lib/review/can_fix.md#proof-strategy) · [実行結果](../../../docs/verification/review.md)

```mermaid
flowchart LR
  n00["強い条件から開始（不可）"] --> n01["条件を外す（不可）"] --> n02["戻す（可）"] --> n03["修正済み（不可）"]
```

**Caption:** 同じ強い条件でも、比較の前後で結果が変わる。

対象は単一の演習で初期状態から到達できる記録の状態。外部への送信や保存は含めない。TLC はモデルを検査し、実装との対応はテストで調べる。

## Decisions

- **教材からの解釈**　修正に進めるのは強い仕様を選び直した時点とする。条件を外したままでは進めない。
- **確認待ち**　この解釈で進める。人による意図の確認と異なるモデル系統によるレビューは未完了。

# Entrypoints

## 1. [`canFix`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/review.ts#L49-L51)

- **Description:** 両仕様の比較後、両条件が有効で未修正の場合だけ真を返す.

### Formal Model

<details>
<summary>Formal model</summary>

[`ReviewSpec.tla:109-110`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L109-L110)

```tla
\* Repair is offered exactly when both specifications were compared and the stronger one is active.
RepairOffer == InRecords => (OffersFix(s) <=> Ready)
```

</details>

### Invariants

<details>
<summary>Repair is offered exactly when both specifications were compared and the stronger one is active.</summary>

```mermaid
flowchart LR
  n00["未指定"] --> n01["条件を追加して比較"] --> n02["修正可能"] --> n03["修正後は不可"]
```

**Caption:** 両方を比較し、強い条件が有効で、まだ修正していない場合に限り修正できる。

**Formal model**

[`ReviewSpec.tla:109-110`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L109-L110)

```tla
\* Repair is offered exactly when both specifications were compared and the stronger one is active.
RepairOffer == InRecords => (OffersFix(s) <=> Ready)
```

**Tests**

<details>
<summary>Scenario: 条件を外した状態での修正を防ぐ</summary>

```gherkin
@test @checked @RepairOffer
Scenario: 条件を外した状態での修正を防ぐ
  Given 必須を選び合格を予想して条件を外した
  When 修正できるか調べ、条件を戻して調べ直す
  Then 最初は不可で、戻すと可能になる
```

</details>

<details>
<summary>Scenario: 最初から必須でも比較は必要</summary>

```gherkin
@differential @passed
Scenario: 最初から必須でも比較は必要
  Given 必須を選び合格を予想した直後
  When 実装とモデルで修正の可否を求める
  Then どちらも偽を返す
```

</details>

</details>

# Glossary

[Glossary](glossary.md)
