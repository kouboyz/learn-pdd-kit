Status: draft

# 演習を再開する　readProgress Specification

| Author(s) | Tags |
| --- | --- |
| Learn PDD Kit 開発者（草案） | `progress`, `TypeScript`, `TLA+` |

# Summary

- **What it does:** 途中の画面から続け、完了後は判断の根拠を読み直せる。
- **Entrypoints:**
  - `readProgress`: 保存値を検査して現在の演習を復元し、使えない記録では理由を区別して依頼に戻す.

[計画一覧](__plan__.md) · [調査記録](../../../research/lib/progress/read_progress.md) · [検査方針](../../../research/lib/progress/read_progress.md#proof-strategy) · [実行結果](../../../docs/verification/progress.md)

```mermaid
flowchart LR
  A["保存列"] --> B["最初から順に再生"] --> C["途中または振り返り"]
  B -->|不正| D["依頼"]
```

**Caption:** 復元時に記録を書き換えない。回答や判断は受理できた操作から求める。

同一オリジンの専用キーを読み取る。記録なしなら依頼、不正なら警告付きの依頼、読み込み不能ならこの画面だけで学習する。JSON と版の検査は[単体テスト](../../../tests/progress.test.mjs)で扱う。TLC には解析後の操作列を与える。

## Decisions

- **今回の前提**　初回回答と比較中の条件を分ける。保存形式は版1の1件に限り、整合した履歴を誰が作ったかは認証しない。
- **確認待ち**　人による意図の確認と異なるモデル系統による承認は未完了。有限モデルの検査と実装のテストまでを扱う。

# Entrypoints

## 1. [`readProgress`](https://github.com/kouboyz/learn-pdd-kit/blob/41d103f2356127c34be57ee7e87988266cc76096/src/lib/progress.ts#L42-L58)

- **Description:** 保存値を検査して現在の演習を復元し、使えない記録では理由を区別して依頼に戻す.

### Formal Model

<details>
<summary>Formal model</summary>

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/41d103f2356127c34be57ee7e87988266cc76096/src/lib/Progress.model/ProgressSpec.tla#L9-L12)

```tla
\* The saved attempt restores the last successful checkpoint even after later write failures.
Checkpoint ==
    (Accepted(durable) /\ Restore(durable) = checkpoint)
      /\ (access = "clean" => <<local, screen>> = <<durable, checkpoint>>)
```

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/41d103f2356127c34be57ee7e87988266cc76096/src/lib/Progress.model/ProgressSpec.tla#L16-L18)

```tla
\* The in-memory path restores the exact page, including the first choices and comparison mode.
RoundTrip ==
    (Fits(local) /\ Accepted(local)) /\ Restore(local) = screen
```

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/41d103f2356127c34be57ee7e87988266cc76096/src/lib/Progress.model/ProgressSpec.tla#L29-L37)

```tla
\* A rejected action, a reset command or a third toggle invalidates the whole saved path.
RejectInvalid ==
    access = "clean" =>
        \A a \in Inputs \cup {"unknown"} :
            LET bad == Append(local, a)
            IN (a \in {"restart", "reconsider"} \/ Advance(screen, a) = screen
                \/ (a = "toggle" /\ screen.mode = "compare" /\ screen.condition = screen.initialIntent))
               => \A p \in {bad} \cup {Append(bad, b) : b \in Inputs} :
                         <<Accepted(p), Restore(p)>> = <<FALSE, Empty>>
```

</details>

### Invariants

<details>
<summary>The saved attempt restores the last successful checkpoint even after later write failures.</summary>

```mermaid
flowchart LR
  A["予想の直前まで保存済み"] --> B["合格予想の保存に失敗して再読込"] --> C["予想の直前に戻る"]
```

**Caption:** 再開する位置は最後に保存できた場面で決まる。

**Formal model**

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/41d103f2356127c34be57ee7e87988266cc76096/src/lib/Progress.model/ProgressSpec.tla#L9-L12)

```tla
\* The saved attempt restores the last successful checkpoint even after later write failures.
Checkpoint ==
    (Accepted(durable) /\ Restore(durable) = checkpoint)
      /\ (access = "clean" => <<local, screen>> = <<durable, checkpoint>>)
```

**Tests**

<details>
<summary>Scenario: 保存できなかった回答は次の読み込みに現れない</summary>

```gherkin
@test @checked @Checkpoint
Scenario: 保存できなかった回答は次の読み込みに現れない
  Given 予想の直前まで保存済み
  When 合格予想の保存に失敗して再読込
  Then 予想の直前に戻る
```

</details>

</details>

<details>
<summary>The in-memory path restores the exact page, including the first choices and comparison mode.</summary>

```mermaid
flowchart LR
  A["必須を選び合格を予想"] --> B["条件を外して戻し、再開"] --> C["必須と予想を保ち、修正できる"]
```

**Caption:** 条件の切り替えが偶数回でも比較済みの印を残す。

**Formal model**

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/41d103f2356127c34be57ee7e87988266cc76096/src/lib/Progress.model/ProgressSpec.tla#L16-L18)

```tla
\* The in-memory path restores the exact page, including the first choices and comparison mode.
RoundTrip ==
    (Fits(local) /\ Accepted(local)) /\ Restore(local) = screen
```

**Tests**

<details>
<summary>Scenario: 比較を終えた強い仕様を再開する</summary>

```gherkin
@test @checked @SpotRestored
Scenario: 比較を終えた強い仕様を再開する
  Given 必須を選び合格を予想
  When 条件を外して戻し、再開
  Then 必須と予想を保ち、修正できる
```

</details>

</details>

<details>
<summary>A rejected action, a reset command or a third toggle invalidates the whole saved path.</summary>

```mermaid
flowchart LR
  A["必須を選び合格を予想"] --> B["比較を抜いて修正を追記"] --> C["列を無効と判定"]
```

**Caption:** 正しい接頭部分だけを復元しない。照合例の確認を抜いた最終判断も同様に拒否する。

**Formal model**

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/41d103f2356127c34be57ee7e87988266cc76096/src/lib/Progress.model/ProgressSpec.tla#L29-L37)

```tla
\* A rejected action, a reset command or a third toggle invalidates the whole saved path.
RejectInvalid ==
    access = "clean" =>
        \A a \in Inputs \cup {"unknown"} :
            LET bad == Append(local, a)
            IN (a \in {"restart", "reconsider"} \/ Advance(screen, a) = screen
                \/ (a = "toggle" /\ screen.mode = "compare" /\ screen.condition = screen.initialIntent))
               => \A p \in {bad} \cup {Append(bad, b) : b \in Inputs} :
                         <<Accepted(p), Restore(p)>> = <<FALSE, Empty>>
```

**Tests**

<details>
<summary>Scenario: 比較を抜いた列を受け入れない</summary>

```gherkin
@test @checked @SpotFirst
Scenario: 比較を抜いた列を受け入れない
  Given 必須を選び合格を予想
  When 比較を抜いて修正を追記
  Then 列を無効と判定
```

</details>

</details>

# Glossary

[Glossary](glossary.md)
