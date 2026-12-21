Status: draft

# 演習を進める　advance Specification

| Author(s) | Tags |
| --- | --- |
| Learn PDD Kit 開発者（草案） | `review`, `TypeScript`, `TLA+` |

# Summary

- **What it does:** モデルと Rust の判定を順に修正し、外部照合の模擬テストを踏まえてマージを判断できる。
- **Entrypoints:**
  - `advance`: 現在の状態と操作から次の状態を返し、今できない操作では状態を保つ.

[計画一覧](__plan__.md) · [調査記録](../../../research/lib/review/advance.md) · [検査方針](../../../research/lib/review/advance.md#proof-strategy) · [実行結果](../../../docs/verification/review.md)

```mermaid
flowchart TD
  A["回答と計画承認・予想"] --> B["両仕様を比べてモデルを修正"]
  B --> C["Rust の証明失敗を確認"] --> D["判定を修正して再検査"] --> E["PR に戻る"]
  E -->|直接| F["照合テストを依頼"]
  E -->|先にマージを試す| G["未確認の仮定に気づく"] --> F
  F --> H["照合の2例か3例を模擬実行"] --> I["結果を確認して判断"] --> J["振り返り"]
```

**Caption:** Rust の判定を修正してから PR に戻る。どちらの経路でも照合テストの結果を読んでから判断する。

対象は単一の演習で初期状態から到達できる状態。入力は [Action の21種類](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/review.ts#L35-L38)。外部への送信や保存は含めない。TLC はモデルを検査し、実装との対応はテストで調べる。

## Decisions

- **教材からの解釈**　比較した記録が必要な理由は、同じ判定でも条件を足すと反例が現れると学ぶため。修正時は強い条件を保つ。
- **模擬 IDE での操作**　同じ PR の依頼、回答、計画の草案、検査の記録を順にたどる。資料とチャットの切り替えは演習を進めず、回答や予想を上書きしない。再開時はその段階で読む資料や会話を開く。Rust の再検査の記録を読んでから PR に戻る。
- **Answer:** 導入で目的を説明し、演習 3 で検証計画を承認する。検証レポートで自分の判断を振り返る。[設計方針](../../../docs/vision.md#入門演習でひとつの-pr-をレビューする)
- **計画の承認**　照合テストは基本の2例か、大文字違いを加えた3例を選ぶ。予想から振り返りまで範囲を保ち、回答を選び直すか最初からやり直すと消す。
- **判定の検証**　モデル修正後に、同じ PR の Rust 関数 `login` の証明を依頼する。一致でも拒否する誤りを見つけて修正を依頼し、再検査後に PR に戻る。依頼は模擬で、Verus の失敗・成功は[事前の記録](../../../docs/examples/rust/replay-0.0.13.md)を読む。
- **外部照合の確認**　判定の証明は照合結果の正しさを保証しない。そこで照合テストを依頼し、計画した例を模擬実行する。大文字違いを加えた場合は誤って一致と判定する例が見つかる。結果を確認した後はどちらの判断も選べる。
- **検査の範囲**　演習のモデルは、操作の順序と選択内容を扱う。入力文字列、記録の内容、外部照合、実際のツール実行は対象外。導入とレポートの閲覧は試行を変えない。
- **確認待ち**　異なるモデル系統によるレビューは未完了。

# Entrypoints

## 1. [`advance`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/review.ts#L53-L115)

- **Description:** 現在の状態と操作から次の状態を返し、今できない操作では状態を保つ.

### Formal Model

<details>
<summary>Formal model</summary>

[`ReviewSpec.tla:27-35`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L27-L35)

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

[`ReviewSpec.tla:47-54`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L47-L54)

```tla
\* Compare both specifications and fix the model before checking, repairing and rechecking the Rust function.
RepairOrder ==
    /\ (s.mode = "fixed" \/ s.step \in AfterFix) <=> "fix" \in events
    /\ (s.step \in AfterFix) <=> "compare" \in events
    /\ (s.step \in AfterRepair) <=> "repair" \in events
    /\ (s.step \in AfterRerun) <=> "rerun" \in events
    /\ ("fix" \in events => Compared)
    /\ IF InRecords THEN Selection ELSE s.mode = "-" /\ s.condition = "-"
```

[`ReviewSpec.tla:56-66`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L56-L66)

```tla
\* Both routes return to the PR after the recheck and require the matching tests and report before the final choice.
DecisionOrder ==
    /\ (s.step \in AfterReview) <=> "review" \in events
    /\ (s.step \in AfterRequest) <=> "ask" \in events
    /\ (s.step \in AfterRun) <=> "runTests" \in events
    /\ (s.step \in {"decide", "reflection"}) <=> "read" \in events
    /\ (s.step = "reflection") <=> (s.decision \in Choices)
    /\ Value(s.decision) = (events \cap Choices)
    /\ s.earlyMerge = (IF "ask" \notin events THEN "-"
                       ELSE IF "earlyMerge" \in events THEN "early" ELSE "direct")
    /\ (s.step = "gap") <=> ("earlyMerge" \in events /\ "ask" \notin events)
```

[`ReviewSpec.tla:68-73`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L68-L73)

```tla
\* Restart clears the attempt at reflection and reconsider returns to the question.
CleanStart ==
    LET restart == IF s.step = "reflection" THEN Blank("request") ELSE s
        reconsider == IF s.initialIntent \in Answers THEN Blank("intent") ELSE s
        clean == (events = {} <=> s = Blank("request")) /\ (events = {"send"} <=> s = Blank("intent"))
    IN Move(s, "restart") = restart /\ Move(s, "reconsider") = reconsider /\ clean
```

[`ReviewSpec.tla:94-100`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L94-L100)

```tla
\* Only the actions available at this stage change the attempt.
StageActions ==
    LET enabled == {a \in Inputs : Move(s, a) # s}
        back == IF s.initialIntent \in Answers THEN {"reconsider"} ELSE {}
    IN  /\ enabled = Forward \cup back
        /\ Forward # {}
        /\ (s.step \in {"predict", "records"} \cup AfterFix) <=> (events \cap {"confirm", "addCase"} # {})
```

[`ReviewClients.tla:23-28`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewClients.tla#L23-L28)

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

[`ReviewSpec.tla:27-35`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L27-L35)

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
  And Rust の証明依頼、修正依頼、再検査を経て PR に戻る
  And 照合テストを直接依頼し、模擬実行の結果を確認して保留する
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
<summary>Compare both specifications and fix the model before checking, repairing and rechecking the Rust function.</summary>

```mermaid
flowchart LR
  n00["仕様を比較"] --> n01["モデル修正"] --> n02["Rust の証明失敗"] --> n03["修正案"] --> n04["再検査"] --> n05["PR"]
```

**Caption:** 強い仕様を保ってモデルを直す。同じ条件で Rust の判定を検証し、修正案を再検査してから PR に戻る。

**Formal model**

[`ReviewSpec.tla:47-54`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L47-L54)

```tla
\* Compare both specifications and fix the model before checking, repairing and rechecking the Rust function.
RepairOrder ==
    /\ (s.mode = "fixed" \/ s.step \in AfterFix) <=> "fix" \in events
    /\ (s.step \in AfterFix) <=> "compare" \in events
    /\ (s.step \in AfterRepair) <=> "repair" \in events
    /\ (s.step \in AfterRerun) <=> "rerun" \in events
    /\ ("fix" \in events => Compared)
    /\ IF InRecords THEN Selection ELSE s.mode = "-" /\ s.condition = "-"
```

**Tests**

<details>
<summary>Scenario: モデルの修正から Rust の再検査までは PR に戻れない</summary>

```gherkin
@test @checked @SpotAddedRequirement
Scenario: モデルの修正から Rust の再検査までは PR に戻れない
  Given 未指定を選び違反を予想してから条件を加えた
  When モデルを修正し、Rust の証明依頼、修正依頼、再検査の各段階で PR への復帰を試す
  Then モデル修正時の記録は3件になり、最初の回答と予想が残る
  And 修正依頼を飛ばして再検査はできず、再検査後だけ PR に戻れる
```

</details>

</details>

<details>
<summary>Both routes return to the PR after the recheck and require the matching tests and report before the final choice.</summary>

```mermaid
flowchart LR
  n00["再検査後の PR"] --> n01["直接依頼 または 先にマージを試してから依頼"] --> n02["照合を模擬実行"] --> n03["結果を確認"] --> n04["マージか保留"]
```

**Caption:** どちらの経路でも照合テストを依頼し、模擬実行の結果を確認してから判断する。振り返りでは経路と判断を区別できる。

**Formal model**

[`ReviewSpec.tla:56-66`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L56-L66)

```tla
\* Both routes return to the PR after the recheck and require the matching tests and report before the final choice.
DecisionOrder ==
    /\ (s.step \in AfterReview) <=> "review" \in events
    /\ (s.step \in AfterRequest) <=> "ask" \in events
    /\ (s.step \in AfterRun) <=> "runTests" \in events
    /\ (s.step \in {"decide", "reflection"}) <=> "read" \in events
    /\ (s.step = "reflection") <=> (s.decision \in Choices)
    /\ Value(s.decision) = (events \cap Choices)
    /\ s.earlyMerge = (IF "ask" \notin events THEN "-"
                       ELSE IF "earlyMerge" \in events THEN "early" ELSE "direct")
    /\ (s.step = "gap") <=> ("earlyMerge" \in events /\ "ask" \notin events)
```

**Tests**

<details>
<summary>Scenario: 先にマージを試しても照合を依頼できる</summary>

```gherkin
@test @checked @SpotEarlyAttempt
Scenario: 先にマージを試しても照合を依頼できる
  Given 必須を選び合格を予想し、PR で先にマージを試した
  When 照合の確認前に判断を試し、テストを依頼して模擬実行の結果を確認後に保留する
  Then 早すぎる判断は拒否され、先にマージを試した経路と最終的な保留が残る
```

</details>

<details>
<summary>Scenario: 直接依頼して確認する</summary>

```gherkin
@test @checked @SpotDirectRequest
Scenario: 直接依頼して確認する
  Given 未指定を選び違反を予想し、Rust の再検査後に PR に戻った
  When 照合テストを直接依頼し、模擬実行と結果確認の前後でマージを試す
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

[`ReviewSpec.tla:68-73`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L68-L73)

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

[`ReviewSpec.tla:94-100`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewSpec.tla#L94-L100)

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

[`ReviewClients.tla:23-28`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/ReviewClients.tla#L23-L28)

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
  When 条件を外して戻し、モデル修正、Rust の証明依頼、修正依頼、再検査を経て PR に戻る
  And 照合テストを直接依頼し、模擬実行して結果を確認し、保留する
  Then 必須、3例、違反予想、直接依頼、保留を記録した振り返りに着く
  And やり直すと最初の依頼に戻る
```

</details>

</details>

# Glossary

[Glossary](glossary.md)
