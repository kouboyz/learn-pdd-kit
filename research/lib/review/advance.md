# advance　初回の判断を振り返るまで

[調査一覧](__research__.md) · [検証計画](../../../plans/lib/review/advance.md) · [用語と前提](../../../plans/lib/review/glossary.md) · [実行記録](../../../docs/verification/review.md)

## 教材から決めたこと

[学習目標](../../../docs/vision.md)は、何を検査し、なぜマージするか保留するかを説明すること。全員拒否のまま仕様だけを変えると、弱い仕様では見えなかった誤りが強い仕様で表れる。次にその強い仕様を保って判定を変える。学習者が最初に何を求めたかと、比較中の条件の両方が必要になる。

[振り返りの文面](../../../src/data/reflection.ts)は最初の回答で変わる。早期マージを試したか、最後に何を判断したかでも変わる。予想と違っても先へ進める。正誤で経路を閉じると、この学び方が成立しない。

演習 3 では、照合結果が正しいという仮定をどの例で確かめるか選び、計画を承認する。演習 5 の模擬 IDE では選んだ範囲のテストコードを読み、ターミナルで模擬実行する。[模擬結果](../../../src/data/mergeReview.ts#L11-L19)では、登録値 `mugi42` と数字違いの `mugi43` は期待どおり。先頭だけ大文字の `Mugi42` を加えると、照合処理が誤って一致を返す例が見つかる。

次に、どちらの計画でも真偽2通りの照合結果を修正済みモデルと PR の実装に渡す。一致のとき実装だけが拒否する。モデルを固定して判定の実装だけを直し、同じ2入力で差が消えることを確認する。この修正で外部の照合処理は変わらない。演習 4 の記録と区別するため、比較・変更・再検査はすべて模擬操作と示す。[PDD Kit の差分テスト](https://github.com/githubnext/pdd-kit/blob/0.0.13/packages/core/docs/spec-quality.md#how-the-checks-work)を簡略化した例であり、実装の証明や実際のトレースの再生ではない。

食い違いを見つけた場面と再検査後には、別の教材である [Rust 関数の証明記録](../../../docs/examples/rust/replay-0.0.13.md)を読む。模擬 PR の JavaScript や外部の照合処理にその結論を適用しない。記録の閲覧で演習の状態は変えない。振り返りでは選んだテスト範囲に応じて、確認した例と残る問題を読み分ける。

## 実装との対応

演習 1〜4 の[模擬 IDE](../../../src/components/IdeWorkspace.astro)は、依頼と質問ではチャット、仕様では計画、検査では設定や事前の実行記録を中心に見せる。計画に残す最初の回答と、比較中の設定は区別する。スマホの表示切り替えは画面内に限り、`advance` に渡す操作や保存内容には加えない。再開時の表示、予想前に結果を見せないこと、PR へ戻った後の表示は[ブラウザテスト](../../../tests/browser-progress.mjs)で確かめる。TLC の検査範囲に DOM やレイアウトは含めない。

[演習画面](../../../src/scripts/review.ts#L120-L137)はボタンの操作名を [updateProgress](../progress/update_progress.md) に渡す。下表は [advance](../../../src/lib/review.ts#L53-L115) 単体が受理する操作。表にない段階での操作は同じ状態を返す。

| 段階 | 受理する操作と結果 | 教材上の意味 |
| --- | --- | --- |
| `request` → `intent` | `send` | 依頼を読んで質問へ進む |
| `intent` → `spec` | `required` または `unspecified` を `initialIntent` に記録 | 一致時の許可を求めるか自分で決める |
| `spec` → `predict` → `records/first` | `confirm` で `scope` を `basic`、`addCase` で `case` にする。その後に `pass` または `violation` を `prediction` に記録 | 条件、仮定、検証方法を承認してから結果を予想する |
| `records/first` または `compare` | `toggle` で `condition` を反転して `compare` へ | [表示する記録](visible_records.md)を両仕様に増やす。再比較もできる |
| `records/compare` → `fixed` → `review` | [修正可能](can_fix.md)なら `fix`、その後に `review` | 強い仕様で判定だけを直し、修正後の記録を経て PR に戻る |
| `review` → `gap` | `earlyMerge` | 仮の判断で未確認の項目に気づく |
| `review` または `gap` → `testCode` | `ask` で経路を `earlyMerge` に記録 | 同じ IDE でエージェントのテストコードを読む |
| `testCode` → `tests` | `runTests` で模擬実行 | コマンドが合ったときだけ、選んだ2例または3例の結果を表示する。入力は送信も保存もしない |
| `tests` → `mismatch` | `compare` | 照合結果が一致した場合に実装だけが拒否することを見つける |
| `mismatch` → `patch` | `repair` | エージェントに実装修正を依頼してコードの差分を読む |
| `patch` → `rechecked` | `rerun` | 同じ2入力でもう一度比較する |
| `rechecked` → `decide` | `read` で最終判断へ | 再検査の結果を確認して PR に戻る |
| `decide` → `reflection` | `merge` または `hold` を `decision` に記録 | どちらの結論でも完了 |
| `reflection` → `request` | `restart` | 回答、テスト範囲、予想、経路、判断を消す |
| `spec` 以降 → `intent` | `reconsider` | 依頼後の質問に戻し、回答以降を捨てる |

`reconsider` は振り返りでも関数が受理し、[既存テスト](../../../tests/review.test.mjs)がその結果を期待する。[画面](../../../src/components/ReviewStep.astro)はそこで選び直しボタンを出さない。操作可能な範囲の違いとして扱った。

## Proof strategy

1. [Review.tla](../../../src/lib/Review.model/Review.tla) は関数を1回呼ぶたびに1件のレコードを返す。欠損は `"-"`、`earlyMerge` は真なら `"early"`、偽なら `"direct"`。`Apply` は拒否も含め全操作を扱う。`Take` と `Next` は変化だけを列挙し、無効操作の自己ループで行き止まりを隠さない。
2. [ReviewSpec.tla](../../../src/lib/Review.model/ReviewSpec.tla) は実装の変数と独立に、受理した操作を集合として覚える。比較の回数や順番は保持せず、切り替えのたびに両条件を行き来することを `Selection` が確認する。`StageActions` は許す操作の集合を各状態で照合する。`testCode` でだけ `runTests` を、`tests` から順に `compare`、`repair`、`rerun` を、`rechecked` でだけ `read` を許し、`DecisionOrder` で到達段階と履歴の両方を見る。
3. [MCReview.tla](../../../src/lib/Review.model/MCReview.tla) が両者を結び、`KeepChoices` で回答・テスト範囲・予想の保持、`RepairOrder` で修正と PR の順番、`CleanStart` で戻り先と全項目の消去を調べる。`RejectWrongEvidence` と `RejectWrongState` は、履歴から範囲の選択を抜いた場合や、履歴を保って状態から範囲を消した場合にも矛盾を検出できるか調べる。
4. [ReviewClients.tla](../../../src/lib/Review.model/ReviewClients.tla) の `CanFinish` は初期状態から **2回答 × 2範囲 × 2予想 × 2経路 × 2判断** の操作列を構成する。全手が有効で状態が変わり、指定した値を持つ振り返りに着き、やり直すと最初の依頼に戻れることを確かめる。`ReviewSpots.cfg` で検査する。本人の操作に公平性を置かない。比較を延々と繰り返せるため、「すべての実行がいつか終わる」は要求しない。
5. [実装の再生テスト](../../../src/lib/Review.model/crosscheck/replay.mjs) は実際の `advance` を幅優先でたどり、各状態への最短の操作列に21入力を1つずつ追加する。無効なら同じ参照かも調べる。追加の操作列は固定シードで有効操作を多めに選び、拒否、やり直し、連続比較も候補に含める。

[Replay.tla](../../../src/lib/Review.model/crosscheck/Replay.tla) は操作列ごとに番号と位置を持ち、初期値、入力、遷移先、表示用の値が一致したときだけ位置を進める。最後の一手では、観測した他の状態にも同じ操作で遷移できないかを調べる。1件ずつ到達性を問う[公式の再生手順](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/tla/references/refinement-and-traces.md)をまとめて実行し、TLC の `-dump` から各番号の終端到達を確認する。再生モデルの `PASS` だけで一致とは判断しない。

[SpotTestScope](../../../src/lib/Review.model/ReviewSpots.tla#L7-L35) では、未指定・合格予想・直接依頼・保留を共通にし、範囲だけを変える。予想から振り返りまで、実装の比較・修正依頼・再検査の各段階も含めて `basic` と `case` がそれぞれ残るかを調べる。

1タブ・1人・同期的な関数呼び出しを想定する。入力順は任意。通信、保存、状態の外部注入、DOM、認可や秘密の取り扱いは含まない。TS の型で表せるだけの値は初期状態からの到達を保証しない。例えば `first` で `condition` と `initialIntent` が違う状態は型に合っても到達しない。

## 2026年12月22日の検査結果

[演習の検査](../../../tests/review-model.sh)で、TLC は `MCReview` と `ReviewSpots` の各184状態を調べ、違反を検出しなかった。[一時コピーの検査](../../../src/lib/Review.model/negative.mjs)では、再検査時に範囲を基本の2例に戻すなどの故障10件と、具体例の期待を反転した6件で想定した反例を得た。

TypeScript の到達184状態 × 21操作の3,864列に、シード `phase4a` で各32操作の100列を追加した。再生した3,964列で不一致は0件。これは演習の進め方を調べるテストで、TypeScript 実装の形式証明は行っていない。
