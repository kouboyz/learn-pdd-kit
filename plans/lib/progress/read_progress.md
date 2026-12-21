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

**Caption:** 復元時に記録を書き換えない。回答、照合テストの範囲、判断は受理できた操作から求める。

演習5で中断したとき、照合テスト、モデルと実装の食い違い、修正案、再検査の結果を区別して再開する。照合テストを直接依頼した場合も、マージを試してから依頼した場合も同じ順序を守る。

同一オリジンの専用キーを読み取る。記録なしなら依頼、不正なら警告付きの依頼、読み込み不能ならこの画面だけで学習する。JSON の解析、版の検査、旧版の変換は[単体テスト](../../../tests/progress.test.mjs)で扱う。TLC は版3の操作列を扱う。

## Decisions

- **今回の前提**　初回回答と比較中の条件を分ける。保存は1件に限り、整合した履歴を誰が作ったかは認証しない。
- **テスト範囲の復元**　計画の承認時に選んだ範囲を復元する。`confirm` は基本の2例、`addCase` は大文字違いを含む3例。どちらでも実装の比較・修正・再検査を済ませたかは別に判定する。
- **旧版の扱い**　版1では依頼直後に結果を開いていたため、`ask` の直後に `runTests` を補う。版1・2の最終判断前は照合テストの結果から比較に進む。完了済みなら当時の判断を旧版の記録として読み直せる。差分テストを行ったことにはしない。版1の `runTests`、版1・2の `compare`、`repair`、`rerun` は拒否する。
- **確認待ち**　人による意図の確認と異なるモデル系統による承認は未完了。有限モデルの検査と実装のテストまでを扱う。

# Entrypoints

## 1. [`readProgress`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/progress.ts#L67-L83)

- **Description:** 保存値を検査して現在の演習を復元し、使えない記録では理由を区別して依頼に戻す.

### Formal Model

<details>
<summary>Formal model</summary>

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L9-L12)

```tla
\* The saved attempt restores the last successful checkpoint even after later write failures.
Checkpoint ==
    (Accepted(durable) /\ Restore(durable) = checkpoint)
      /\ (access = "clean" => <<local, screen>> = <<durable, checkpoint>>)
```

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L16-L18)

```tla
\* The in-memory path restores the exact page, including the first choices and comparison mode.
RoundTrip ==
    (Fits(local) /\ Accepted(local)) /\ Restore(local) = screen
```

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L29-L37)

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

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L9-L12)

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

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L16-L18)

```tla
\* The in-memory path restores the exact page, including the first choices and comparison mode.
RoundTrip ==
    (Fits(local) /\ Accepted(local)) /\ Restore(local) = screen
```

**Tests**

<details>
<summary>Scenario: 模擬 IDE の各段階で選んだ範囲を復元できる</summary>

```gherkin
@test @checked @SpotSavedScope
Scenario: 模擬 IDE の各段階で選んだ範囲を復元できる
  Given 一致時の許可を未指定として保存し、照合テストの範囲はまだ選んでいない
  When confirm と addCase の各経路で合格を予想し、仕様比較とモデル修正を経てテストを直接依頼する
  And 照合、比較、修正依頼、再検査、結果確認を経て保留する
  Then 予想とテストコードから振り返りまでの各段階で復元した範囲はそれぞれ basic と case になる
  And 振り返りでは保留の判断も復元する
```

</details>

<details>
<summary>Scenario: 旧版で結果を読んだ直後なら比較前から再開する</summary>

```gherkin
@unit @passed
Scenario: 旧版で結果を読んだ直後なら比較前から再開する
  Given 版1または版2で大文字違いを含む3例を選び、照合結果を読んだが最終判断はしていない
  When readProgress で記録を開く
  Then 3例の選択を保って照合結果を開き、比較を飛ばして結果確認には進めない
  And 保存内容は変わらない
```

</details>

<details>
<summary>Scenario: 旧版の最終判断には新しい検査結果を加えない</summary>

```gherkin
@unit @passed
Scenario: 旧版の最終判断には新しい検査結果を加えない
  Given 版1または版2で基本の2例か大文字違いを含む3例を選び、マージを保留した
  When readProgress で記録を開く
  Then テスト範囲と保留の判断を旧版の完了記録として復元する
  And モデルと実装の比較、修正依頼、再検査を操作列に加えない
```

</details>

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

**Caption:** 正しい接頭部分だけを復元しない。照合テスト、比較、修正依頼、再検査、結果の確認のいずれかを抜いた最終判断も拒否する。

**Formal model**

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L29-L37)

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
<summary>Scenario: テスト範囲が二重に記録された列を拒否する</summary>

```gherkin
@test @checked @RejectInvalid
Scenario: テスト範囲が二重に記録された列を拒否する
  Given 未指定を選び、基本の2例を表す confirm まで保存した
  When その直後に addCase を追記した列を読み込む
  Then 列全体を無効とし、最初の依頼に戻る
```

</details>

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

<details>
<summary>Scenario: テストコードを開いたところから再開する</summary>

```gherkin
@test @checked @SpotTestCode
Scenario: テストコードを開いたところから再開する
  Given 照合テストを依頼した直後の版3の記録がある
  When 演習を再開する
  Then テストコードが開き、模擬実行を飛ばして比較に進めない
```

</details>

<details>
<summary>Scenario: 比較、修正依頼、再検査を別々に復元する</summary>

```gherkin
@test @checked @SpotComparison
Scenario: 比較、修正依頼、再検査を別々に復元する
  Given 照合テストの結果を開いた記録がある
  When モデルと実装を比べ、修正を依頼し、再検査する
  Then 各操作の直後に再開でき、再検査の前に結果確認を済ませた記録は無効になる
```

</details>

</details>

# Glossary

[Glossary](glossary.md)
