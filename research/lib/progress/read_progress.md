# readProgress　保存した操作から再開地点を決める

[調査一覧](__research__.md) · [検証計画](../../../plans/lib/progress/read_progress.md) · [用語と前提](../../../plans/lib/progress/glossary.md) · [実行記録](../../../docs/verification/progress.md)

## 初回の結果と比較済みの結果

最初に「必ず許可する」を選び、結果を予想したとします。条件を外して戻すと、選んでいる条件は最初と同じです。ここで条件だけを保存すると、[修正に進めるか](../review/can_fix.md)を復元できません。

そこで、依頼から受理した操作を順に保存します。[演習の規則](../review/advance.md)を最初から適用すれば、回答、予想、比較状況、照合テストを頼んだ経路、最終判断を同じ手順で復元できます。結果の文面は[教材の記録](../../../src/data/checks.ts)から読みます。比較を繰り返しても、[保存する操作は13個以内](../../../docs/verification/progress-spec.md)です。

## 演習5の再開地点

テストコードと模擬結果を別々の画面にすると、同じ `ask` で終わる記録でも、更新前に中断した人は結果を、更新後の人はコードを見ていたことになります。保存時の版で区別します。

| 記録 | 再開地点 |
| --- | --- |
| 版1の `ask` 直後、版2の `ask → runTests` 直後 | 模擬結果 |
| 版2の `ask` 直後 | テストコード |
| どちらの版でも、有効な `read` の直後 | 最終判断 |

版1は最大12手です。版1に存在しなかった `runTests` を含む記録は拒否し、それ以外は `ask` 直後に `runTests` を補って現行の遷移規則で検査します。補った操作は再開地点の対応付けに使います。本人がコードを読んだことやテストが実行されたことを示す記録には使えません。

## 読み出した値の扱い

[`readProgress`](../../../src/lib/progress.ts) は `learn-pdd-kit:login-review` だけを読み、書き込みません。[トップ](../../../src/scripts/home.ts)と[演習](../../../src/scripts/review.ts)は同じ規則で再開地点を決めます。

| 読み出したもの | 戻り値とその理由 |
| --- | --- |
| キーがない | `ready` で最初の依頼。次の保存で「まだキーがない」と照合できるよう `raw` は `null` |
| 正しい記録 | `ready` で最後に保存した場面。最終判断まで進んでいれば振り返り |
| 形式や順序が不正な記録 | `invalid` で最初の依頼。途中まで採用せず、次の保存前の照合に元の文字列を残す |
| 読み取り自体の失敗 | `unavailable` で最初の依頼。既存の記録を確認できないので `raw` を `undefined` とし、画面内だけで進める |

保存文字列は JavaScript の `length` で1,024以下。JSON の項目は数値の版（`1` または `2`）、小文字の16進数32桁の更新 ID、操作の配列の3つです。各操作は文字列で、[遷移関数](../../../src/lib/review.ts)が状態を変える必要があります。やり直しの命令や3連続の切り替えは、[通常の保存](update_progress.md)では生じないため拒否します。

## Proof strategy

- [モデル](../../../src/lib/Progress.model/Progress.tla)の `Replay` は1手でも不正なら列全体を拒否し、`Decode` が初期状態を返します。[仕様](../../../src/lib/Progress.model/ProgressSpec.tla)の `RejectInvalid` は有効な列に不正な1手を加えた場合と、そこにさらに1手加えた場合を調べます。例えば `ask` の直後に `merge` を足しても、確認を飛ばして復習には進めません。
- `RoundTrip` は画面内の列から今の状態を、`Checkpoint` は保存した列から直近の保存成功時の状態を復元できるか調べます。[具体例](../../../src/lib/Progress.model/ProgressSpots.tla)の `SpotFirst` と `SpotRestored` は、切り替えが0回と2回のときの修正可否を区別します。
- `SpotTestCode` では `ask` 直後に再開しても、`runTests` を経ずに `read` へ進めないことを調べます。
- [実装との照合](update_progress.md#proof-strategy)では、操作をそのまま末尾に足した保存値の受理・拒否も比べます。TLC が扱うのは現行の操作列です。JSON、版の検査、旧版の変換、更新 ID、読み取り例外は[単体テスト](../../../tests/progress.test.mjs)で扱います。順序まで整った偽の記録を見分ける仕組みはありません。
