# readProgress　保存した操作から再開地点を決める

[調査一覧](__research__.md) · [検証計画](../../../plans/lib/progress/read_progress.md) · [用語と前提](../../../plans/lib/progress/glossary.md) · [実行記録](../../../docs/verification/progress.md)

## 初回の結果と比較済みの結果

最初に「必ず許可する」を選び、結果を予想したとします。条件を外して戻すと、選んでいる条件は最初と同じです。ここで条件だけを保存すると、[修正に進めるか](../review/can_fix.md)を復元できません。

そこで、依頼から受理した操作を順に保存します。[演習の規則](../review/advance.md)を最初から適用すれば、回答、照合テストの範囲、予想、モデルと Rust の修正状況、照合テストを頼んだ経路、最終判断を同じ手順で復元できます。結果の文面は[教材の記録](../../../src/data/checks.ts)から読みます。比較を繰り返しても、[保存する操作は16個以内](../../../docs/verification/progress-spec.md)です。

[計画を承認する3手目](../../../src/lib/review.ts#L66-L68)が `confirm` なら基本の2例、`addCase` なら大文字違いを加えた3例です。[旧版の試行](../../../tests/progress.test.mjs#L133-L221)でもこの選択を保ちます。両方の操作が続くと後の操作は予想の段階で拒否され、列全体が無効になります。どちらの範囲を選んだかだけでは、Rust 関数の証明を依頼したことにはなりません。

## 演習5の再開地点

版4では Rust の判定を検証してから PR に戻り、外部照合の仮定を確かめます。版3の `compare` は照合テスト後の比較であり、今回の Rust 関数の証明依頼とは意味が異なります。旧版に新しい結果を結び付けないよう、保存時の版で復元方法を分けます。

| 記録 | 再開地点 |
| --- | --- |
| 版4の `compare`、`repair`、`rerun` の直後 | 順に、証明失敗、修正案、再検査の結果 |
| 版4の `review`、`earlyMerge` の直後 | PR、または未確認の仮定の説明 |
| 版4の `ask`、`runTests`、`read` の直後 | 順に、照合のテストコード、模擬結果、最終判断 |
| 版1〜3で `fix` まで | 保存した段階 |
| 版1〜3で `fix` より後、最終判断前 | モデルの修正直後。Rust 関数の証明依頼から進む |
| 版1〜3で最終判断済み | 旧版の判断を読み取り専用で振り返る |

[旧版の復元](../../../src/lib/progress.ts#L26-L52)では `fix` の直後に `review` が続き、任意の `earlyMerge` を挟んで `ask` に進みます。`read` までに版2からは `runTests`、版3ではさらに `compare`、`repair`、`rerun` が必要です。最終判断は `merge` または `hold`。版1の上限は12手、版2は13手、版3・4は16手です。

不正な列の途中までを採用することはありません。正しい旧版の列で、`fix` より後から戻す場合は `legacyRewound`、完了時は元の操作列と判断を保ち `legacyCompleted` を付けます。保存値にこれらの印は書き込みません。

## 読み出した値の扱い

[`readProgress`](../../../src/lib/progress.ts) は `learn-pdd-kit:login-review` だけを読み、書き込みません。[トップ](../../../src/scripts/home.ts)と[演習](../../../src/scripts/review.ts)は同じ規則で再開地点を決めます。

| 読み出したもの | 戻り値とその理由 |
| --- | --- |
| キーがない | `ready` で最初の依頼。次の保存で「まだキーがない」と照合できるよう `raw` は `null` |
| 正しい記録 | `ready` で版ごとの再開地点。最終判断まで進んでいれば振り返り |
| 形式や順序が不正な記録 | `invalid` で最初の依頼。途中まで採用せず、次の保存前の照合に元の文字列を残す |
| 読み取り自体の失敗 | `unavailable` で最初の依頼。既存の記録を確認できないので `raw` を `undefined` とし、画面内だけで進める |

保存文字列は JavaScript の `length` で1,024以下。JSON の項目は数値の版（`1`、`2`、`3`、`4`）、小文字の16進数32桁の更新 ID、操作の配列の3つです。各操作は文字列で、版4では[遷移関数](../../../src/lib/review.ts)が状態を変える必要があります。やり直しの命令や3連続の切り替えは、[通常の保存](update_progress.md)では生じないため拒否します。

## Proof strategy

- [モデル](../../../src/lib/Progress.model/Progress.tla)の `Replay` は1手でも不正なら列全体を拒否し、`Decode` が初期状態を返します。[仕様](../../../src/lib/Progress.model/ProgressSpec.tla)の `RejectInvalid` は有効な列に不正な1手を加えた場合と、そこにさらに1手加えた場合を調べます。例えば `ask` の直後に `merge` を足しても、確認を飛ばして復習には進めません。
- `RoundTrip` は画面内の列から今の状態を、`Checkpoint` は保存した列から直近の保存成功時の状態を復元できるか調べます。[具体例](../../../src/lib/Progress.model/ProgressSpots.tla)の `SpotFirst` と `SpotRestored` は、切り替えが0回と2回のときの修正可否を区別します。
- [SpotSavedScope](../../../src/lib/Progress.model/ProgressSpots.tla#L9-L33) は未指定から始め、3手目だけが違う2通りを比べます。予想、Rust の証明依頼から再検査まで、照合テストの依頼から振り返りまでの各段階で、復元した範囲が同じか調べます。
- `SpotComparison` ではモデル修正後から Rust の証明依頼、修正依頼、再検査を順に復元し、再検査の前に PR へ戻れないことを調べます。`SpotTestCode` では `ask` 直後に再開しても、`runTests` を経ずに `read` へ進めないことを調べます。
- [実装との照合](update_progress.md#proof-strategy)では、操作をそのまま末尾に足した保存値の受理・拒否も比べます。TLC が扱うのは現行の操作列です。JSON、版の検査、旧版の変換、更新 ID、読み取り例外は[単体テスト](../../../tests/progress.test.mjs)で扱います。順序まで整った偽の記録を見分ける仕組みはありません。
