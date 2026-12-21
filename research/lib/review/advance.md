# advance　初回の判断を振り返るまで

[調査一覧](__research__.md) · [検証計画](../../../plans/lib/review/advance.md) · [用語と前提](../../../plans/lib/review/glossary.md) · [実行記録](../../../docs/verification/review.md)

## 教材から決めたこと

[学習目標](../../../docs/vision.md)は、何を検査し、なぜマージするか保留するかを説明すること。全員拒否のまま仕様だけを変えると、弱い仕様では見えなかった誤りが強い仕様で表れる。次にその強い仕様を保って判定を変える。学習者が最初に何を求めたかと、比較中の条件の両方が必要になる。

[振り返りの文面](../../../src/data/reflection.ts)は最初の回答で変わる。早期マージを試したか、最後に何を判断したかでも変わる。予想と違っても先へ進める。正誤で経路を閉じると、この学び方が成立しない。

演習 3 で照合結果が正しいと仮定し、その仮定をどの例で試すか選ぶ。両仕様を比較し、強い仕様のままモデルの判定を直した後、同じ条件を模擬 PR の [Rust 関数 `login`](../../../docs/examples/rust/src/lib.rs#L9-L17) にも求める。

[Verus の実行記録](../../../docs/examples/rust/replay-0.0.13.md)で、全員拒否の関数は「一致なら許可」を満たさない。同じ入力 `true` で、修正後のモデルは許可し、この関数は拒否する。関数の戻り値を `false` から `matches` に直すと、Verus は両条件を確認した。ブラウザでは証明依頼と修正を模擬し、事前の記録を読む。入力をそろえた比較と、関数の証明を区別する。

判定関数の入力は真偽だけで、外部照合が正しいかは分からない。そこで PR に戻り、模擬 IDE の [`tests/matching.rs`](../../../src/data/mergeReview.ts#L8-L30) で照合を試す。[模擬結果](../../../src/data/mergeReview.ts#L32-L51)では、登録値 `mugi42` と数字違いの `mugi43` は期待どおり。先頭だけ大文字の `Mugi42` を加えると、照合処理が誤って一致を返す。判定の証明が成立しても誤った照合結果を信じて許可する例になる。

## 実装との対応

[模擬 IDE](../../../src/components/IdeWorkspace.astro)は、依頼と質問ではチャット、仕様では計画、検査では設定や事前の実行記録を中心に見せる。計画に残す最初の回答と、比較中の設定は区別する。スマホの表示切り替えは画面内に限り、`advance` に渡す操作や保存内容には加えない。再開時の表示、予想前に結果を見せないこと、PR へ戻った後の表示は[ブラウザテスト](../../../tests/browser-progress.mjs)で確かめる。TLC の検査範囲に DOM やレイアウトは含めない。

[演習画面](../../../src/scripts/review.ts#L122-L139)はボタンの操作名を [updateProgress](../progress/update_progress.md) に渡す。下表は [advance](../../../src/lib/review.ts#L53-L115) 単体が受理する操作。表にない段階での操作は同じ状態を返す。

| 段階 | 受理する操作と結果 | 教材上の意味 |
| --- | --- | --- |
| `request` → `intent` | `send` | 依頼を読んで質問へ進む |
| `intent` → `spec` | `required` または `unspecified` を `initialIntent` に記録 | 一致時の許可を求めるか自分で決める |
| `spec` → `predict` → `records/first` | `confirm` で `scope` を `basic`、`addCase` で `case` にする。その後に `pass` または `violation` を `prediction` に記録 | 条件、仮定、検証方法を承認してから結果を予想する |
| `records/first` または `compare` | `toggle` で `condition` を反転して `compare` へ | [表示する記録](visible_records.md)を両仕様に増やす。再比較もできる |
| `records/compare` → `records/fixed` | [修正可能](can_fix.md)なら `fix` | 強い仕様を保ち、モデルの判定だけを直す |
| `records/fixed` → `mismatch` | `compare` | 模擬 PR の `src/lib.rs` にある `login` の証明を依頼し、一致時にも拒否する誤りを確認する |
| `mismatch` → `patch` | `repair` | Rust の修正案を読む |
| `patch` → `rechecked` | `rerun` | 同じ条件で再検査した記録を確認する |
| `rechecked` → `review` | `review` | PR に戻り、外部照合が正しいという仮定を検討する |
| `review` → `gap` | `earlyMerge` | 仮の判断で未確認の項目に気づく |
| `review` または `gap` → `testCode` | `ask` で経路を `earlyMerge` に記録 | 模擬 IDE で `tests/matching.rs` を読む |
| `testCode` → `tests` | `runTests` で模擬実行 | 計画した2例または3例の結果を表示する |
| `tests` → `decide` | `read` | 照合結果を確認し、検証レポートを読む |
| `decide` → `reflection` | `merge` または `hold` を `decision` に記録 | どちらの結論でも完了 |
| `reflection` → `request` | `restart` | 回答、テスト範囲、予想、経路、判断を消す |
| `spec` 以降 → `intent` | `reconsider` | 依頼後の質問に戻し、回答以降を捨てる |

`reconsider` は振り返りでも関数が受理し、[既存テスト](../../../tests/review.test.mjs)がその結果を期待する。[画面](../../../src/components/ReviewStep.astro)はそこで選び直しボタンを出さない。操作可能な範囲の違いとして扱った。

## Proof strategy

1. [Review.tla](../../../src/lib/Review.model/Review.tla) は関数を1回呼ぶたびに1件のレコードを返す。欠損は `"-"`、`earlyMerge` は真なら `"early"`、偽なら `"direct"`。`Apply` は拒否も含め全操作を扱う。`Take` と `Next` は変化だけを列挙し、無効操作の自己ループで行き止まりを隠さない。
2. [ReviewSpec.tla](../../../src/lib/Review.model/ReviewSpec.tla) は実装の変数と独立に、受理した操作を集合として覚える。比較の回数や順番は保持せず、切り替えのたびに両条件を行き来することを `Selection` が確認する。`StageActions` は許す操作の集合を各状態で照合する。モデル修正後は `compare`、`repair`、`rerun` を順に経てから `review` で PR に戻る。`runTests` は `testCode` でだけ、`read` は `tests` でだけ許す。
3. [MCReview.tla](../../../src/lib/Review.model/MCReview.tla) が両者を結び、`KeepChoices` で回答・テスト範囲・予想の保持、`RepairOrder` でモデル修正から Rust の再検査まで、`DecisionOrder` で PR への復帰、照合テストの依頼経路、模擬実行、結果確認と判断の順番、`CleanStart` で戻り先と全項目の消去を調べる。`RejectWrongEvidence` と `RejectWrongState` は、履歴から範囲の選択を抜いた場合や、履歴を保って状態から範囲を消した場合にも矛盾を検出できるか調べる。
4. [ReviewClients.tla](../../../src/lib/Review.model/ReviewClients.tla) の `CanFinish` は初期状態から **2回答 × 2範囲 × 2予想 × 2経路 × 2判断** の操作列を構成する。全手が有効で状態が変わり、指定した値を持つ振り返りに着き、やり直すと最初の依頼に戻れることを確かめる。`ReviewSpots.cfg` で検査する。本人の操作に公平性を置かない。比較を延々と繰り返せるため、「すべての実行がいつか終わる」は要求しない。
5. [実装の再生テスト](../../../src/lib/Review.model/crosscheck/replay.mjs) は実際の `advance` を幅優先でたどり、各状態への最短の操作列に21入力を1つずつ追加する。無効なら同じ参照かも調べる。追加の操作列は固定シードで有効操作を多めに選び、拒否、やり直し、連続比較も候補に含める。

[Replay.tla](../../../src/lib/Review.model/crosscheck/Replay.tla) は操作列ごとに番号と位置を持ち、初期値、入力、遷移先、表示用の値が一致したときだけ位置を進める。最後の一手では、観測した他の状態にも同じ操作で遷移できないかを調べる。1件ずつ到達性を問う[公式の再生手順](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/tla/references/refinement-and-traces.md)をまとめて実行し、TLC の `-dump` から各番号の終端到達を確認する。再生モデルの `PASS` だけで一致とは判断しない。

[SpotTestScope](../../../src/lib/Review.model/ReviewSpots.tla#L7-L35) では、未指定・合格予想・直接依頼・保留を共通にし、範囲だけを変える。予想から振り返りまで、Rust の証明依頼・修正依頼・再検査の各段階も含めて `basic` と `case` がそれぞれ残るかを調べる。

1タブ・1人・同期的な関数呼び出しを想定する。入力順は任意。通信、保存、状態の外部注入、DOM、認可や秘密の取り扱いは含まない。TS の型で表せるだけの値は初期状態からの到達を保証しない。例えば `first` で `condition` と `initialIntent` が違う状態は型に合っても到達しない。

## 2026年12月22日の検査結果

[演習の検査](../../../tests/review-model.sh)で、TLC は `MCReview` と `ReviewSpots` の各160状態を調べ、違反を検出しなかった。[一時コピーの検査](../../../src/lib/Review.model/negative.mjs)では、再検査時に範囲を基本の2例に戻すなどの故障10件と、具体例の期待を反転した6件で想定した反例を得た。

TypeScript の到達160状態 × 21操作の3,360列に、シード `phase4a` で各32操作の100列を追加した。再生した3,460列で不一致は0件。これは演習の進め方を調べるテストで、TypeScript 実装の形式証明は行っていない。
