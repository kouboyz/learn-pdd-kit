# Glossary

<details>
<summary>Glossary</summary>

Shared vocabulary for humans and agents.

## 学習記録

**試行**:
1人が依頼から最終判断まで進む1回の演習。最初の回答と比較中の条件は[別の値](../review/glossary.md)として扱う。

**操作列**:
今の試行で受理した操作を順に並べたもの。画面内の列は `local`、保存した列は `durable`。[照合テストの範囲](../review/glossary.md)は3手目の `confirm` か `addCase` で決まる。比較の切り替えは[最大2回分](../../../docs/verification/progress-spec.md)を残す。

**更新 ID**:
保存ごとに生成する32桁の16進数 `revision`。同じ操作列を持つ別の試行を区別する。

**再開地点**:
[復元後の画面](../../../research/lib/progress/read_progress.md)とそこで選べる操作。`screen` は現在の演習状態、`Empty` は依頼だけの初期状態、`checkpoint` は直近の保存成功時の状態。

**復習**:
最終判断を終えた試行の見直し。振り返り中は明示的なやり直しだけが記録を変えられる。

**旧版の記録**:
版1〜3の試行。完了済みの印が `legacyCompleted`、途中の試行をモデル修正直後まで戻した印が `legacyRewound`。どちらも画面内だけで使う。

## モデルの読み方

**復元**:
[`Accepted`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Progress.model/MCProgress.tla) は操作列が有効かを示す。`Fits` は16手以内という条件。`Restore` は有効な列なら再生後の状態、不正な列なら初期状態。

**更新**:
[`Inputs`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Review.model/Review.tla) は21種類の操作。`Advance` は演習単体の次の状態。`Submit` は[保存まで含む操作結果](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Progress.model/Progress.tla)。

**操作結果**:
[`Current`](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Progress.model/ProgressSpec.tla) は今の画面、画面内の列、保存列、読み書きの状態の組。`Attempt(a, ok)` は操作 `a` を試した後の組で、`ok` は書き込む場合の成否。

**読み書きの状態**:
`access` は保存内容と一致する `clean`、未保存の `dirty`、読めず画面内だけで進む `denied`、別タブのやり直しで古くなった `stale` のいずれか。`invalidated` は別タブのやり直しを独立に記録する印。

## 検査

**Invariant**:
到達できる全状態で成り立つべき条件。例えば「復習だけで完了記録が変わらない」。

**Test**:
具体的な入力に対する期待結果の検査。モデル上の例と[実装を動かす照合](../../../research/lib/progress/update_progress.md#proof-strategy)を区別する。
_Avoid_: SPOT

**Formal spec**:
実装に直接付ける形式契約。この TypeScript 実装には付けていない。

**Formal model**:
保存・復元・復習の状態と操作を表す[有限モデル](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/Progress.model/Progress.tla)。TLC の検査対象。

## Relationships

- 保存先は1演習につき1件。未保存の操作があれば、画面の試行が保存済みの試行より先に進んでいる場合がある。
- 最初からのやり直しは空の列、回答の選び直しは依頼1手だけの列を保存する。

## Flagged ambiguities

- 保存失敗後の「再開」は最後に保存できた場面を開くこと。画面内だけで進めた操作は含まない。
- モデルでやり直しが失敗すると、読み書きの状態は変わらない。実装の `resetFailed` は画面への通知で、モデルでは区別しない。

## Trusted Computing Base

**演習の遷移と復元** *(assumed)*:
操作名と状態をモデルに正しく写せると仮定する。JSON の解析、版・更新 ID の検査、版1〜3の再開地点の変換と旧版の復習は実装側で扱う。→ [操作列の再生](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/progress.ts#L26-L79)

**保存先と更新 ID** *(assumed)*:
書き込み失敗時には以前の値が残り、更新ごとに発行する ID は衝突しないと仮定する。→ [照合と ID の発行](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/progress.ts#L119-L128)

**タブ間の排他** *(assumed)*:
モデルでは照合と書き込みを1手とする。Web Locks を使わない場合、照合後に別タブが書き込む競合は範囲外。→ [ロックの取得](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/lib/progress.ts#L130-L137)

**トップの操作** *(assumed)*:
途中からでも完了後でもやり直しの入力は確認済みと仮定する。 → [トップ](https://github.com/kouboyz/learn-pdd-kit/blob/fe349e7cc3997740195f936fcd3db229fa8847e3/src/scripts/home.ts#L28-L38)

**演習画面の操作** *(assumed)*:
やり直しの入力は学習者が確認したものと仮定する。確認画面や通知の表示はブラウザで調べる。 → [演習](https://github.com/kouboyz/learn-pdd-kit/blob/ec88339e86d6df3c9774f9a37a925b7b74cad870/src/scripts/review.ts#L122-L132)

</details>
