Status: draft

# 演習を進める　advance Specification

| Author(s) | Tags |
| --- | --- |
| Learn PDD Kit 開発者（草案） | `review`, `TypeScript`, `TLA+` |

# Summary

- **What it does:** 照合テストの範囲を選んで計画を承認し、仕様の比較と照合テストを経てモデルと実装を比べる。実装の修正を依頼して再検査し、判断を振り返れる。
- **Entrypoints:**
  - `advance`: 現在の状態と操作から次の状態を返し、今できない操作では状態を保つ.

[計画一覧](__plan__.md) · [調査記録](../../../research/lib/review/advance.md) · [検査方針](../../../research/lib/review/advance.md#proof-strategy) · [実行結果](../../../docs/verification/review.md)

```mermaid
flowchart TD
  A["回答・テスト範囲の選択と計画の承認・予想"] --> B["両仕様を比較して修正"] --> C["PR に戻る"]
  C -->|直接| D["テストコードの作成を依頼"]
  C -->|先にマージ| E["未確認の説明"] --> D
  D --> I["照合の2例か3例を模擬実行"] --> J["モデルと実装の差を発見"]
  J --> K["実装の修正を依頼"] --> F["再検査の結果を確認"] --> G["最終判断"] --> H["検証レポート"]
```

**Caption:** 最初にマージを選んでも、照合の確認に戻る。振り返りでやり直すと、最初の依頼に戻る。

対象は単一の演習で初期状態から到達できる状態。入力は [Action の21種類](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/review.ts#L35-L38)。外部への送信や保存は含めない。TLC はモデルを検査し、実装との対応はテストで調べる。

## Decisions

- **教材からの解釈**　比較した記録が必要な理由は、同じ判定でも条件を足すと反例が現れると学ぶため。修正時は強い条件を保つ。
- **模擬 IDE での操作**　同じ PR の依頼、回答、計画の草案、検査の記録を順にたどる。資料とチャットの切り替えは演習を進めず、回答や予想を上書きしない。再開時はその段階で読む資料や会話を開く。修正後の記録を読んでから PR の判断へ戻る。
- **Answer:** 導入で目的を説明し、演習 3 で検証計画を承認する。演習 5 では照合テストに続いてモデルと実装の差に気づき、エージェントに修正を依頼して再検査する。演習 6 で検証レポートと自分の判断を振り返る。[設計方針](../../../docs/vision.md#入門演習でひとつの-pr-をレビューする)
- **計画の承認**　基本の2例で承認するか、大文字違いを加えた3例で承認する。予想、仕様比較、PR、照合テスト、実装の比較・修正・再検査、判断、振り返りまで範囲を保つ。回答の選び直しや最初からのやり直しで消す。
- **結果の読み分け**　追加した大文字違いの例では、模擬の照合処理が誤って一致を返す。どちらの範囲でも、判定の比較と再検査は同じ真偽2通りで行う。判定の修正後も照合の失敗は残る。[Rust 関数の証明記録](../../../docs/examples/rust/replay-0.0.13.md)は独立した教材として比較時と再検査後に示す。JavaScript の実装を証明したとは扱わない。
- **検査の範囲**　作成依頼、照合テスト、差分テスト、実装の修正依頼、再検査、結果確認を別の操作として扱う。導入とレポートの閲覧は試行を変えない。入力文字列、テストコードの実行、照合の正しさは進行モデルの外にある。
- **確認待ち**　異なるモデル系統によるレビューは未完了。

# Entrypoints

## 1. [`advance`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/review.ts#L53-L115)

- **Description:** 現在の状態と操作から次の状態を返し、今できない操作では状態を保つ.

### Formal Model

<details>
<summary>Formal model</summary>

[`ReviewSpec.tla:27-35`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewSpec.tla#L27-L35)

```tla
\* The first answer, planned test scope and prediction stay with the attempt through reflection.
KeepChoices ==
    /\ Value(s.initialIntent) = (events \cap Answers)
    /\ (s.scope = "case") <=> "addCase" \in events
    /\ (s.scope = "basic") <=> "confirm" \in events
    /\ (s.scope = "-") <=> s.step \in {"request", "intent", "spec"}
    /\ Value(s.prediction) = (events \cap Forecasts)
    /\ (s.step \in {"records"} \cup AfterFix) <=> s.prediction \in Forecasts
    /\ (s.step \in {"spec", "predict", "records"} \cup AfterFix) <=> s.initialIntent \in Answers
```

[`ReviewSpec.tla:47-52`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewSpec.tla#L47-L52)

```tla
\* Repair follows comparison with both conditions active and precedes PR review.
RepairOrder ==
    /\ (s.mode = "fixed" \/ s.step \in AfterFix) <=> "fix" \in events
    /\ (s.step \in AfterFix) <=> "review" \in events
    /\ ("fix" \in events => Compared)
    /\ IF InRecords THEN Selection ELSE s.mode = "-" /\ s.condition = "-"
```

[`ReviewSpec.tla:54-66`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewSpec.tla#L54-L66)

```tla
\* Both routes require running the tests, comparing the implementation with the model, requesting a repair and confirming the rerun before the final choice.
DecisionOrder ==
    /\ (s.step \in AfterRequest) <=> "ask" \in events
    /\ (s.step \in AfterRun) <=> "runTests" \in events
    /\ (s.step \in AfterComparison) <=> "compare" \in events
    /\ (s.step \in AfterRepair) <=> "repair" \in events
    /\ (s.step \in AfterRerun) <=> "rerun" \in events
    /\ (s.step \in {"decide", "reflection"}) <=> "read" \in events
    /\ (s.step = "reflection") <=> (s.decision \in Choices)
    /\ Value(s.decision) = (events \cap Choices)
    /\ s.earlyMerge = (IF "ask" \notin events THEN "-"
                       ELSE IF "earlyMerge" \in events THEN "early" ELSE "direct")
    /\ (s.step = "gap") <=> ("earlyMerge" \in events /\ "ask" \notin events)
```

[`ReviewSpec.tla:68-73`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewSpec.tla#L68-L73)

```tla
\* Restart clears the attempt at reflection and reconsider returns to the question.
CleanStart ==
    LET restart == IF s.step = "reflection" THEN Blank("request") ELSE s
        reconsider == IF s.initialIntent \in Answers THEN Blank("intent") ELSE s
        clean == (events = {} <=> s = Blank("request")) /\ (events = {"send"} <=> s = Blank("intent"))
    IN Move(s, "restart") = restart /\ Move(s, "reconsider") = reconsider /\ clean
```

[`ReviewSpec.tla:94-100`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewSpec.tla#L94-L100)

```tla
\* Only the actions available at this stage change the attempt.
StageActions ==
    LET enabled == {a \in Inputs : Move(s, a) # s}
        back == IF s.initialIntent \in Answers THEN {"reconsider"} ELSE {}
    IN  /\ enabled = Forward \cup back
        /\ Forward # {}
        /\ (s.step \in {"predict", "records"} \cup AfterFix) <=> (events \cap {"confirm", "addCase"} # {})
```

[`ReviewClients.tla:23-28`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewClients.tla#L23-L28)

```tla
\* With either test scope, every learner can finish on either route and start over.
CanFinish ==
    state = Initial =>
        \A i \in {"required", "unspecified"}, choice \in {"confirm", "addCase"},
           p \in {"pass", "violation"}, route \in {"early", "direct"}, d \in {"merge", "hold"} :
            Complete(i, choice, p, route, d)
```

</details>

### Invariants

<details>
<summary>The first answer, planned test scope and prediction stay with the attempt through reflection.</summary>

```mermaid
flowchart LR
  n00["必須・3例・合格予想"] --> n01["条件を外す"] --> n02["比較中は未指定、回答は必須のまま"]
```

**Caption:** 比較中の条件を変えても、最初の回答、照合テストの範囲、予想は振り返りまで残る。

**Formal model**

[`ReviewSpec.tla:27-35`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewSpec.tla#L27-L35)

```tla
\* The first answer, planned test scope and prediction stay with the attempt through reflection.
KeepChoices ==
    /\ Value(s.initialIntent) = (events \cap Answers)
    /\ (s.scope = "case") <=> "addCase" \in events
    /\ (s.scope = "basic") <=> "confirm" \in events
    /\ (s.scope = "-") <=> s.step \in {"request", "intent", "spec"}
    /\ Value(s.prediction) = (events \cap Forecasts)
    /\ (s.step \in {"records"} \cup AfterFix) <=> s.prediction \in Forecasts
    /\ (s.step \in {"spec", "predict", "records"} \cup AfterFix) <=> s.initialIntent \in Answers
```

**Tests**

<details>
<summary>Scenario: 承認した照合テストの範囲を振り返りまで保つ</summary>

```gherkin
@test @checked @SpotTestScope
Scenario: 承認した照合テストの範囲を振り返りまで保つ
  Given 一致時の許可を未指定とし、照合テストの範囲はまだ選んでいない
  When 2例と3例の各計画で合格を予想し、両仕様を比較してモデルを修正する
  And PR からテストを直接依頼し、照合、比較、修正依頼、再検査、結果確認を経て保留する
  Then 予想から振り返りまで各段階の範囲はそれぞれ basic と case のまま残る
  And 予想前に回答を選び直す場合も振り返りからやり直す場合も範囲は未選択に戻る
```

</details>

<details>
<summary>Scenario: 最初の回答は比較の基準になる</summary>

```gherkin
@test @checked @SpotRequiredFirst
Scenario: 最初の回答は比較の基準になる
  Given 必須を選び合格を予想した直後
  When 修正を試し、次に条件を外す
  Then 修正は拒否され、比較中の条件は未指定に変わり、回答は必須で予想は合格のまま
```

</details>

</details>

<details>
<summary>Repair follows comparison with both conditions active and precedes PR review.</summary>

```mermaid
flowchart LR
  n00["未指定"] --> n01["条件を追加"] --> n02["比較"] --> n03["両条件で修正"] --> n04["PR"]
```

**Caption:** 両仕様を比較し、強い条件を保って判定を修正した後に PR に戻る。

**Formal model**

[`ReviewSpec.tla:47-52`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewSpec.tla#L47-L52)

```tla
\* Repair follows comparison with both conditions active and precedes PR review.
RepairOrder ==
    /\ (s.mode = "fixed" \/ s.step \in AfterFix) <=> "fix" \in events
    /\ (s.step \in AfterFix) <=> "review" \in events
    /\ ("fix" \in events => Compared)
    /\ IF InRecords THEN Selection ELSE s.mode = "-" /\ s.condition = "-"
```

**Tests**

<details>
<summary>Scenario: 未指定から強い仕様に切り替えて修正する</summary>

```gherkin
@test @checked @SpotAddedRequirement
Scenario: 未指定から強い仕様に切り替えて修正する
  Given 未指定を選び違反を予想してから条件を加えた
  When 修正して PR に戻る
  Then 修正時の記録は3件になり、最初の回答と予想が残り、PR に戻れる
```

</details>

</details>

<details>
<summary>Both routes require running the tests, comparing the implementation with the model, requesting a repair and confirming the rerun before the final choice.</summary>

```mermaid
flowchart LR
  n00["直接依頼 または 先にマージしてから依頼"] --> n03["照合と差分テスト"] --> n04["実装の修正依頼"] --> n01["再検査して確認"] --> n02["マージか保留"]
```

**Caption:** どちらの経路でも最終判断の前に照合と比較、修正依頼、再検査と結果確認が必要で、振り返りで経路と判断を区別できる。

**Formal model**

[`ReviewSpec.tla:54-66`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewSpec.tla#L54-L66)

```tla
\* Both routes require running the tests, comparing the implementation with the model, requesting a repair and confirming the rerun before the final choice.
DecisionOrder ==
    /\ (s.step \in AfterRequest) <=> "ask" \in events
    /\ (s.step \in AfterRun) <=> "runTests" \in events
    /\ (s.step \in AfterComparison) <=> "compare" \in events
    /\ (s.step \in AfterRepair) <=> "repair" \in events
    /\ (s.step \in AfterRerun) <=> "rerun" \in events
    /\ (s.step \in {"decide", "reflection"}) <=> "read" \in events
    /\ (s.step = "reflection") <=> (s.decision \in Choices)
    /\ Value(s.decision) = (events \cap Choices)
    /\ s.earlyMerge = (IF "ask" \notin events THEN "-"
                       ELSE IF "earlyMerge" \in events THEN "early" ELSE "direct")
    /\ (s.step = "gap") <=> ("earlyMerge" \in events /\ "ask" \notin events)
```

**Tests**

<details>
<summary>Scenario: 先にマージしても照合の依頼に戻れる</summary>

```gherkin
@test @checked @SpotEarlyAttempt
Scenario: 先にマージしても照合の依頼に戻れる
  Given 必須を選び合格を予想し、PR で先にマージを試した
  When 未確認のまま判断を試し、照合と比較を行い、修正を依頼し再検査した結果を確認して保留する
  Then 早すぎる判断は拒否され、先にマージを試した経路と最終的な保留が残る
```

</details>

<details>
<summary>Scenario: 直接依頼して確認する</summary>

```gherkin
@test @checked @SpotDirectRequest
Scenario: 直接依頼して確認する
  Given 未指定を選び違反を予想し、修正して PR に戻った
  When テストコードを依頼し、照合、比較、修正依頼、再検査、結果確認の前後でマージを試す
  Then 確認後だけマージでき、直接依頼した経路が残る
```

</details>

</details>

<details>
<summary>Restart clears the attempt at reflection and reconsider returns to the question.</summary>

```mermaid
flowchart LR
  n00["振り返り"] --> n01["やり直し"] --> n02["依頼"]
  n10["回答後"] --> n11["選び直し"] --> n12["質問"]
```

**Caption:** 戻り先は異なり、どちらも前回の回答、テスト範囲、予想、経路、判断を消す。

**Formal model**

[`ReviewSpec.tla:68-73`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewSpec.tla#L68-L73)

```tla
\* Restart clears the attempt at reflection and reconsider returns to the question.
CleanStart ==
    LET restart == IF s.step = "reflection" THEN Blank("request") ELSE s
        reconsider == IF s.initialIntent \in Answers THEN Blank("intent") ELSE s
        clean == (events = {} <=> s = Blank("request")) /\ (events = {"send"} <=> s = Blank("intent"))
    IN Move(s, "restart") = restart /\ Move(s, "reconsider") = reconsider /\ clean
```

**Tests**

<details>
<summary>Scenario: 保留した試行を消す</summary>

```gherkin
@test @checked @SpotChangedMind
Scenario: 保留した試行を消す
  Given 必須と合格予想を選び、早期マージの後に保留した
  When 最初からやり直す
  Then 依頼だけの初期状態に戻る
```

</details>

<details>
<summary>Scenario: 回答を選び直す</summary>

```gherkin
@test @checked @CleanStart
Scenario: 回答を選び直す
  Given 未指定から比較に進んだ
  When reconsider を送る
  Then 回答、テスト範囲、予想を消して質問に戻る
```

</details>

</details>

<details>
<summary>Only the actions available at this stage change the attempt.</summary>

```mermaid
flowchart LR
  n00["最初から必須"] --> n01["修正を試す"] --> n02["同じ状態"]
  n10["両方を比較して必須"] --> n11["修正"] --> n12["修正済み"]
```

**Caption:** 段階に合う操作だけが状態を変える。確認前の飛び越しや無効な操作を拒否する。

**Formal model**

[`ReviewSpec.tla:94-100`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewSpec.tla#L94-L100)

```tla
\* Only the actions available at this stage change the attempt.
StageActions ==
    LET enabled == {a \in Inputs : Move(s, a) # s}
        back == IF s.initialIntent \in Answers THEN {"reconsider"} ELSE {}
    IN  /\ enabled = Forward \cup back
        /\ Forward # {}
        /\ (s.step \in {"predict", "records"} \cup AfterFix) <=> (events \cap {"confirm", "addCase"} # {})
```

**Tests**

<details>
<summary>Scenario: 初回の強い仕様からは修正に進めない</summary>

```gherkin
@test @checked @StageActions
Scenario: 初回の強い仕様からは修正に進めない
  Given 必須を選んで違反を予想した直後
  When fix を送る
  Then 最初の記録だけを読む状態を保つ
```

</details>

<details>
<summary>Scenario: 比較前の修正を実装と照合する</summary>

```gherkin
@differential @passed
Scenario: 比較前の修正を実装と照合する
  Given 必須を選んで合格を予想した直後
  When 実装に fix を渡して結果を再生する
  Then 同じオブジェクトが返り、モデルの状態と一致する
```

</details>

</details>

<details>
<summary>With either test scope, every learner can finish on either route and start over.</summary>

```mermaid
flowchart LR
  n00["回答・テスト範囲・予想・依頼経路・判断が各2択"] --> n01["振り返り"] --> n02["最初の依頼"]
```

**Caption:** 32通りの組み合わせで完了してやり直せる。操作を続けるかどうかは学習者が決める。

**Formal model**

[`ReviewClients.tla:23-28`](https://github.com/kouboyz/learn-pdd-kit/blob/2d6d94911d48af29f78035211e89f2fa14d32d93/src/lib/Review.model/ReviewClients.tla#L23-L28)

```tla
\* With either test scope, every learner can finish on either route and start over.
CanFinish ==
    state = Initial =>
        \A i \in {"required", "unspecified"}, choice \in {"confirm", "addCase"},
           p \in {"pass", "violation"}, route \in {"early", "direct"}, d \in {"merge", "hold"} :
            Complete(i, choice, p, route, d)
```

**Tests**

<details>
<summary>Scenario: 必須から直接依頼して保留できる</summary>

```gherkin
@test @checked @CanFinish
Scenario: 必須から直接依頼して保留できる
  Given 必須を選び、大文字違いを含む3例で計画を承認して違反を予想する
  When 条件を外して戻し、修正して PR で直接依頼し、照合と比較の後に修正を依頼し、再検査の結果を確認して保留する
  Then 必須、3例、違反予想、直接依頼、保留を記録した振り返りに着く
  And やり直すと最初の依頼に戻る
```

</details>

</details>

# Glossary

[Glossary](glossary.md)
