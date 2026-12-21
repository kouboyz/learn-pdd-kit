# visibleRecords　比較に必要な記録

[調査一覧](__research__.md) · [検証計画](../../../plans/lib/review/visible_records.md) · [用語と前提](../../../plans/lib/review/glossary.md) · [実行記録](../../../docs/verification/review.md)

[教材の3件](../../../src/data/checks.ts)と[手元で検査する設定](../../../docs/examples/login/)を対応させる。「最初の仕様」と呼ぶと、必須を選んだ人が最初に読む 02 と、手元で最初に検査する 01 を取り違える。

| キー | 設定 | 比較で確かめること |
| --- | --- | --- |
| `unspecified` | `01-weak.cfg` | 「違えば拒否」だけでは、全員拒否でも通る。 |
| `required` | `02-strong.cfg` | 同じ判定に `AllowMatch` を課すと、一致しても拒否する反例が出る。 |
| `fixed` | `03-fixed.cfg` | 両条件を保ち、`DenyAll` だけを偽に切り替える。 |

02 から読んだ人には `COUNTEREXAMPLE` しか見えていない。この段階で `PASS` だけを解説すると、目の前の結果を読み違えやすい。[検査記録](../../../src/components/ModelChecks.astro)と判定語の説明を同じキーで表示する。01 と 03 はどちらも `PASS` で、03 を読むときは必ず 01 も残るため、説明は一度でよい。

模擬ターミナルには[ハンズオン](../../../src/data/handsOn.ts)と同じコマンドを使う。入力はその時点で選べる操作に対応する文字列とだけ照らし合わせる。比較前の 03、誤入力、任意のシェルコマンドでは進めない。入力内容は保存も送信もしない。これらの表示と入力の対応はブラウザテストで確かめ、TLC で検査する状態や操作は増やさない。

## Proof strategy

[実装](../../../src/lib/review.ts)の `visibleRecords` に対し、[RecordList](../../../src/lib/Review.model/ReviewSpec.tla) は受理した操作の履歴を使う。比較前は初回の1件、比較後は `unspecified, required`、修正後は末尾に `fixed` が加わる。記録の段階を離れたら空にする。繰り返し条件を外しても比較済みの記録は減らない。

[再生](advance.md#proof-strategy)では照合テストの範囲が異なる場合を含め、到達160状態でキーの並びも照合した。`SpotRequiredFirst` と `SpotAddedRequirement` が具体例。[テスト](../../../tests/review.test.mjs)は記録の内容も調べる。ブラウザが実際に何行表示したかや、ログイン判定の再検査は含まない。

`RecordList` が正しくても、別の行に反例を付けたり、振り返りで最初の回答を取り違えたりする表示上の誤りは残り得る。[ブラウザテスト](../../../tests/browser-progress.mjs)で両方の回答から進み、比較前後と復習時の表示を確かめる。画面ではモデル検査の記録、同じ条件を Rust 関数に課した Verus の実行記録、同じ入力での判定の比較、外部照合の模擬テスト2例または3例を区別する。`visibleRecords` が返すのはモデル検査の記録のキーだけ。判断理由は入力や保存を求めず、既存の操作列で復習できる。
