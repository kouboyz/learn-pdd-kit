# visibleRecords　比較に必要な記録

[調査一覧](__research__.md) · [検証計画](../../../plans/lib/review/visible_records.md) · [用語と前提](../../../plans/lib/review/glossary.md) · [実行記録](../../../docs/phase4a/README.md)

[教材の3件](../../../src/data/checks.ts)では前の2件が全員拒否で、後ろの2件は同じ強い仕様。最初の回答に対応する1件を読んでから、条件だけを変えた2件、判定を直した3件の順に見せる。必須から始めた場合も、比較表では未指定を先に置く。

## Proof strategy

[実装](../../../src/lib/review.ts)の `visibleRecords` に対し、[RecordList](../../../src/lib/Review.model/ReviewSpec.tla) は受理した操作の履歴を使う。比較前は初回の1件、比較後は `unspecified, required`、修正後は末尾に `fixed` が加わる。記録の段階を離れたら空にする。繰り返し条件を外しても比較済みの記録は減らない。

[再生](advance.md#proof-strategy)では到達62状態でキーの並びも照合した。`SpotRequiredFirst` と `SpotAddedRequirement` が具体例。[テスト](../../../tests/review.test.mjs)は記録の内容も調べる。ブラウザが実際に何行表示したかや、ログイン判定の再検査は含まない。
