# canFix　条件を保って判定だけを変える

[調査一覧](__research__.md) · [検証計画](../../../plans/lib/review/can_fix.md) · [用語と前提](../../../plans/lib/review/glossary.md) · [実行記録](../../../docs/verification/review.md)

[教材](../../../src/data/checks.ts)では強い仕様の反例を見た後、両条件を保って判定だけを直す。最初から必須なら、条件を一度外して未指定と比べ、もう一度戻す。未指定からは一度加えればよい。単に現在の条件が必須かを調べると、最初の回答が必須のとき比較を飛ばせてしまう。

## Proof strategy

[実装](../../../src/lib/review.ts)は `mode` と `condition` を使う。[RepairOffer](../../../src/lib/Review.model/ReviewSpec.tla) は、比較操作が履歴にあり、現在が必須で、まだ修正していないことを要求する。[advance](advance.md#proof-strategy) の `StageActions` が実際に `fix` を受け付ける時点も照合する。ボタンの制御だけに依存しない。

照合テストの範囲を変えても、モデルの修正可否は変わらない。`records` で到達可能な32状態のうち、比較後に必須を選択している8状態で真。`first`、未指定の比較中、`fixed` は偽。[再生テスト](../../../src/lib/Review.model/crosscheck/Replay.tla)ではこの32状態だけで関数を呼ぶ。画面上のボタンの可視性は対象外。
