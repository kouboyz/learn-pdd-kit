Status: draft

# 進捗を更新する　updateProgress Specification

| Author(s) | Tags |
| --- | --- |
| Learn PDD Kit 開発者（草案） | `progress`, `TypeScript`, `TLA+` |

# Summary

- **What it does:** 操作を保存し、完了した記録を意図せず変更しない。
- **Entrypoints:**
  - `updateProgress`: 現在の試行と操作を受け取り、保存の成否を区別して画面に返す.

[計画一覧](__plan__.md) · [調査記録](../../../research/lib/progress/update_progress.md) · [検査方針](../../../research/lib/progress/update_progress.md#proof-strategy) · [実行結果](../../../docs/verification/progress.md)

```mermaid
flowchart LR
  A["現在の試行"] --> B["受理した操作"] --> C["前回の保存値と照合"] --> D["新しい記録"]
  C -->|不一致| E["上書きを拒否"]
```

**Caption:** 通常の書き込みに失敗しても演習を続けられる。やり直しの保存に失敗したら元の場面を保つ。

復元または前の更新で得た試行に[21種類の操作](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/review.ts#L35-L38)を渡す。Rust の証明依頼、修正依頼、再検査、PR への復帰、照合テストの依頼と模擬実行、結果の確認を別々に保存する。確認済みのやり直しを除き、完了済みの試行は動かさない。異なるタブで更新されていたら再読み込みを促す。ロックがない環境の同時書き込みは対象外。

## Decisions

- **今回の前提**　保存ごとに更新 ID を変える。比較の切り替えは1回と2回で奇数・正の偶数を表す。読み込み不能で開始した場合は画面内だけでやり直し、以前の保存記録を保護する。
- **テスト範囲**　計画の承認操作で選択を保存する。比較や再検査で上書きしない。回答の選び直しと最初からのやり直しで選択を消す。
- **保存形式**　新たに書き込む記録はすべて版4とする。版1〜3からの再開時にも、保存直前の照合には元の文字列を使い、更新が成功したときにだけ版4に切り替える。
- **確認待ち**　人による意図の確認と異なるモデル系統による承認は未完了。有限モデルの検査と実装のテストまでを扱う。

# Entrypoints

## 1. [`updateProgress`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/progress.ts#L106-L138)

- **Description:** 現在の試行と操作を受け取り、保存の成否を区別して画面に返す.

### Formal Model

<details>
<summary>Formal model</summary>

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L20-L27)

```tla
\* Every accepted forward action saves the complete new attempt on a successful write.
CommitForward ==
    access \in {"clean", "dirty"} =>
        \A a \in Inputs \ {"restart", "reconsider"} :
            LET t == Attempt(a, TRUE)
                goal == Advance(screen, a)
            IN IF goal = screen THEN t = Current
               ELSE t.screen = goal /\ t.access = "clean" /\ t.actions = t.stored
```

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L39-L42)

```tla
\* Reading a completed attempt cannot change it, even when a hidden reconsider action is submitted.
ReadOnly ==
    screen.step = "reflection" =>
        \A a \in Inputs \ {"restart"}, ok \in BOOLEAN : Attempt(a, ok) = Current
```

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L44-L48)

```tla
\* Neither a stale reader nor a failed reset can overwrite an existing record.
ResetBarrier ==
    (invalidated <=> access = "stale")
      /\ (access = "stale" => \A a \in Inputs, ok \in BOOLEAN : Attempt(a, ok) = Current)
      /\ (access # "denied" => \A a \in {"restart", "reconsider"} : Attempt(a, FALSE) = Current)
```

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L50-L58)

```tla
\* A confirmed restart saves only the initial page and reconsider keeps only the request.
FreshAttempt ==
    LET restart == [screen |-> Empty, actions |-> <<>>, stored |-> <<>>, access |-> "clean"]
        intent == [screen |-> [Empty EXCEPT !.step = "intent"], actions |-> <<"send">>,
                   stored |-> <<"send">>, access |-> "clean"]
    IN access \in {"clean", "dirty"} =>
        Attempt("restart", TRUE) = restart
          /\ (screen.initialIntent # "-" /\ screen.step # "reflection" =>
                  Attempt("reconsider", TRUE) = intent)
```

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L60-L74)

```tla
\* Storage failure preserves the durable path and leaves accepted forward actions usable in memory.
FailureSafety ==
    (access = "denied" =>
        \A a \in Inputs, ok \in BOOLEAN :
            LET t == Attempt(a, ok)
                goal == CASE a = "restart" -> Empty
                          [] screen.step = "reflection" -> screen
                          [] OTHER -> Advance(screen, a)
            IN <<t.stored, t.access, t.screen, t.actions>> =
               <<durable, "denied", goal, Attempt(a, ~ok).actions>>)
      /\ (access \in {"clean", "dirty"} =>
        \A a \in Inputs \ {"restart", "reconsider"} :
            LET t == Attempt(a, FALSE)
            IN <<t.stored, t.screen>> = <<durable, Advance(screen, a)>>
                 /\ (t.screen # screen => t.access = "dirty"))
```

</details>

### Invariants

<details>
<summary>Every accepted forward action saves the complete new attempt on a successful write.</summary>

```mermaid
flowchart LR
  A["照合テストを直接依頼して模擬結果を確認"] --> B["保存失敗後に保留を保存"] --> C["再開しても保留のまま"]
```

**Caption:** 通常の保存に失敗しても次に受理した操作でそれまでの列をまとめて書く。

**Formal model**

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L20-L27)

```tla
\* Every accepted forward action saves the complete new attempt on a successful write.
CommitForward ==
    access \in {"clean", "dirty"} =>
        \A a \in Inputs \ {"restart", "reconsider"} :
            LET t == Attempt(a, TRUE)
                goal == Advance(screen, a)
            IN IF goal = screen THEN t = Current
               ELSE t.screen = goal /\ t.access = "clean" /\ t.actions = t.stored
```

**Tests**

<details>
<summary>Scenario: 次の操作で保存を再試行する</summary>

```gherkin
@test @checked @SpotAwaiting
Scenario: 次の操作で保存を再試行する
  Given 照合テストを直接依頼して模擬結果を確認
  When 保存失敗後に保留を保存
  Then 再開しても保留のまま
```

</details>

</details>

<details>
<summary>Reading a completed attempt cannot change it, even when a hidden reconsider action is submitted.</summary>

```mermaid
flowchart LR
  A["早期マージを経てマージで完了"] --> B["回答の選び直しを送る"] --> C["完了状態と保存列を保つ"]
```

**Caption:** 補足の開閉は保存操作を呼び出さない。関数に直接操作を渡しても拒否する。

**Formal model**

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L39-L42)

```tla
\* Reading a completed attempt cannot change it, even when a hidden reconsider action is submitted.
ReadOnly ==
    screen.step = "reflection" =>
        \A a \in Inputs \ {"restart"}, ok \in BOOLEAN : Attempt(a, ok) = Current
```

**Tests**

<details>
<summary>Scenario: 復習時には選び直せない</summary>

```gherkin
@test @checked @SpotCompleted
Scenario: 復習時には選び直せない
  Given 早期マージを経てマージで完了
  When 回答の選び直しを送る
  Then 完了状態と保存列を保つ
```

</details>

</details>

<details>
<summary>Neither a stale reader nor a failed reset can overwrite an existing record.</summary>

```mermaid
flowchart LR
  A["別タブでやり直し済み"] --> B["古いタブから操作"] --> C["空の保存列を保つ"]
```

**Caption:** 更新が無効になった試行では以前の回答を復活させない。やり直しの書き込み失敗でも元の試行を保つ。

**Formal model**

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L44-L48)

```tla
\* Neither a stale reader nor a failed reset can overwrite an existing record.
ResetBarrier ==
    (invalidated <=> access = "stale")
      /\ (access = "stale" => \A a \in Inputs, ok \in BOOLEAN : Attempt(a, ok) = Current)
      /\ (access # "denied" => \A a \in {"restart", "reconsider"} : Attempt(a, FALSE) = Current)
```

**Tests**

<details>
<summary>Scenario: 古いタブからの上書きを防ぐ</summary>

```gherkin
@test @checked @ResetBarrier
Scenario: 古いタブからの上書きを防ぐ
  Given 別タブでやり直し済み
  When 古いタブから操作
  Then 空の保存列を保つ
```

</details>

</details>

<details>
<summary>A confirmed restart saves only the initial page and reconsider keeps only the request.</summary>

```mermaid
flowchart LR
  A["初回の回答、大文字違いの追加、予想を保存"] --> B["回答の選び直しを確定して保存"] --> C["質問に戻る"]
```

**Caption:** 最初からのやり直しでは依頼画面、選び直しでは依頼の次の質問に戻る。

**Formal model**

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L50-L58)

```tla
\* A confirmed restart saves only the initial page and reconsider keeps only the request.
FreshAttempt ==
    LET restart == [screen |-> Empty, actions |-> <<>>, stored |-> <<>>, access |-> "clean"]
        intent == [screen |-> [Empty EXCEPT !.step = "intent"], actions |-> <<"send">>,
                   stored |-> <<"send">>, access |-> "clean"]
    IN access \in {"clean", "dirty"} =>
        Attempt("restart", TRUE) = restart
          /\ (screen.initialIntent # "-" /\ screen.step # "reflection" =>
                  Attempt("reconsider", TRUE) = intent)
```

**Tests**

<details>
<summary>Scenario: 回答を選び直すと依頼だけが残る</summary>

```gherkin
@test @checked @FreshAttempt
Scenario: 回答を選び直すと依頼だけが残る
  Given 初回の回答、大文字違いの追加、予想を保存
  When 回答の選び直しを確定して保存
  Then 回答、テスト範囲、予想を消し、依頼だけを保存して質問に戻る
```

</details>

</details>

<details>
<summary>Storage failure preserves the durable path and leaves accepted forward actions usable in memory.</summary>

```mermaid
flowchart LR
  A["以前の記録を読み込めない"] --> B["この画面で依頼を送る"] --> C["質問へ進み以前の記録は保つ"]
```

**Caption:** 書き込みを試せるのは保存値を読み取れた場合に限る。

**Formal model**

[`ProgressSpec.tla`](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/lib/Progress.model/ProgressSpec.tla#L60-L74)

```tla
\* Storage failure preserves the durable path and leaves accepted forward actions usable in memory.
FailureSafety ==
    (access = "denied" =>
        \A a \in Inputs, ok \in BOOLEAN :
            LET t == Attempt(a, ok)
                goal == CASE a = "restart" -> Empty
                          [] screen.step = "reflection" -> screen
                          [] OTHER -> Advance(screen, a)
            IN <<t.stored, t.access, t.screen, t.actions>> =
               <<durable, "denied", goal, Attempt(a, ~ok).actions>>)
      /\ (access \in {"clean", "dirty"} =>
        \A a \in Inputs \ {"restart", "reconsider"} :
            LET t == Attempt(a, FALSE)
            IN <<t.stored, t.screen>> = <<durable, Advance(screen, a)>>
                 /\ (t.screen # screen => t.access = "dirty"))
```

**Tests**

<details>
<summary>Scenario: 初回に読み込めなくても学習を続ける</summary>

```gherkin
@test @checked @FailureSafety
Scenario: 初回に読み込めなくても学習を続ける
  Given 以前の記録を読み込めない
  When この画面で依頼を送る
  Then 質問へ進み以前の記録は保つ
```

</details>

</details>

# Glossary

[Glossary](glossary.md)
