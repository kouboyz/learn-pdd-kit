# 進捗を保存し、判断を振り返る

**Rust の修正案を読んでいる途中で閉じたら、次は何を確認するのでしょうか。** 版4では修正案をもう一度開き、再検査の結果を確認してから PR に戻ります。照合テストの範囲や最初の回答も引き継ぎます。

[仕様と不変条件](progress-spec.md) · [検証計画](../../plans/lib/progress/__plan__.md) · [設計と照合方法](../../research/lib/progress/__research__.md) · [TLA+ モデル](../../src/lib/Progress.model/)

## 同じ Rust 関数を検証する演習の保存と復元（2026年12月22日）

[演習](review.md)では、モデルを修正した後に Rust 関数の証明を依頼します。証明失敗、修正案、再検査結果を順に読み、PR に戻って外部照合を試します。モデル検査と Rust の証明は事前の記録、照合テストはシミュレーションです。ブラウザには[受理した操作列](progress-spec.md#何を復元してよいか)を保存します。

**版1〜3で完了した人は当時の判断を振り返れます。** 今回の Rust の証明記録は加えません。旧版でモデル修正より後に中断した人は、修正済みのモデルから Rust の証明依頼に進みます。版3の比較を今回の証明依頼とみなすと、新しい検査結果を確認せずに先へ進めてしまうためです。

### 検査結果

`npm run test:progress -- --quality` で、進捗を扱う有限モデルを検査し、版4の操作列で TypeScript と照合しました。

| 検査 | 結果 |
| --- | --- |
| [MCProgress](../../src/lib/Progress.model/MCProgress.cfg) | 固有27,681状態、生成1,219,886、深さ34、未探索0。`PASS` |
| [ProgressSpots](../../src/lib/Progress.model/ProgressSpots.tla) | 7例。固有160状態、生成3,361、深さ17、未探索0。`PASS` |
| [一時モデルの故障注入](../../src/lib/Progress.model/negative.mjs) | 故障19件と具体例の期待値を反転した7件で、想定した条件の反例を検出 |
| [実装との照合](../../research/lib/progress/update_progress.md#proof-strategy) | 6,880列と固定シード `phase4b` で生成した100列の計6,980列。不一致・実行エラー各0件。`progress.ts` の行カバレッジ約80.4% |
| 計画段階の品質検査 | `SPEC QUALITY PASS`。判定可能な変異は仕様54件、モデル52件をすべて検出。判定不能は順に12件、18件 |

例えば、モデル修正後すぐに PR に戻れるよう復元処理を変えると、`RejectInvalid` が違反を検出しました。3例で承認した記録を2例に置き換えると、`RoundTrip` が違反を検出しました。

### 検査の境界

- TLC は版4の操作列を扱います。[進捗の単体テスト](../../tests/progress.test.mjs)は版1〜3の復元を含む26件が成功しました。壊れた JSON の拒否は実装側で確かめ、空の試行から新しい依頼を保存して再読み込みする操作をモデルと照合しました。
- 保存直前の照合と書き込みを1手と仮定し、別タブからのやり直しを扱います。ロックなしで同時に書き込む場合や端末間の同期は対象外です。
- [2件の検証計画](../../plans/lib/progress/__plan__.md)は `draft` です。人による意図確認と異なるモデル系統による承認は未完了です。TypeScript や画面の形式証明は行っていません。

<details>
<summary>以前の検査結果（2026年12月20〜22日、版3まで）</summary>

## テスト範囲の保存と復元（2026年12月22日）

当時の演習では保存形式を版3のままにしました。`confirm` は基本の2例、`addCase` は大文字を含む3例を復元します。旧版の完了記録に当時の演習にない比較や証明結果は加えません。

- `npm run test:progress -- --quality` で `MCProgress` は固有36,225状態、生成1,596,086、深さ34。 `ProgressSpots` は固有184状態、生成3,865、深さ17。どちらも未探索0で `PASS`。
- TypeScript での184状態 × 21操作 × 保存成否、境界183列、生成100列の計8,011列を再生し、不一致・実行エラーは0件でした。旧版の変換は[単体](../../tests/progress.test.mjs)と[ブラウザ](../../tests/browser-progress.mjs)で別に検査しました。
- 復元時に3例を2例に変える故障を含め、一時コピーの故障と具体例の反転で26件の反例を確認しました。計画段階の `SPEC QUALITY PASS`。判定可能な変異は仕様54件、モデル52件をすべて検出し、判定不能は各12件、18件でした。

## 差分テスト追加後の再検査（2026年12月21日）

当時の版3の記録ではモデルとの比較、修正依頼、再検査の各段階で再開できます。[この変更](https://github.com/kouboyz/learn-pdd-kit/commit/fe349e7cc3997740195f936fcd3db229fa8847e3)で `npm run test:progress` を実行しました。

- TLC で `MCProgress` は固有10,027状態、生成422,232、深さ34。`ProgressSpots` は固有94状態、生成1,881、深さ17。どちらも未探索0、違反なし。
- TypeScript とモデルの照合は94状態 × 20操作 × 保存の成否、境界93列、生成100列の計3,953列で不一致0件。
- 版1・2の完了記録には未体験の差分テスト結果を追加せず、判断前の記録は比較できる画面から再開します。この互換処理は単体テストとブラウザテストで確認しました。

## 照合テスト追加時の記録（2026年12月21日）

[版2の記録](https://github.com/kouboyz/learn-pdd-kit/blob/94402fadb9f3a741f3d976c2aed6dc6f3977b5e4/docs/verification/progress-spec.md)はテストコードを表示した時点と、模擬実行の結果を表示した時点を区別します。[該当の実装](https://github.com/kouboyz/learn-pdd-kit/commit/adb34c4ef78ca268d496f2b6014f932c45be265e)で `npm run test:progress` を実行しました。

- TLC で `MCProgress` は固有5,671状態、生成204,858、深さ28。`ProgressSpots` は固有70状態、生成1,191、深さ14。いずれも未探索0、違反なし。
- TypeScript と照合した2,549列（70状態 × 17操作 × 保存成否、追加の境界69列、生成100列）で不一致はありませんでした。
- 版1は依頼直後に結果を表示していたため、読み込み時に模擬実行を補います。版の変換は[単体テスト](../../tests/progress.test.mjs)と[ブラウザテスト](../../tests/browser-progress.mjs)で確認しました。モデルの対象は変換後の操作列です。

## 変更前の画面で確認したこと

以下は教材一覧を追加する前の検証画面です。現在とはトップの構成や一部の文言が異なります。

| 場面 | PC 1,440px | モバイル 390px |
| --- | --- | --- |
| トップに保存した段階と再開ボタンが出る | [トップ](screenshots/1440-resume.png) | [トップ](screenshots/390-resume.png) |
| 比較後の再開でも最初の回答と予想が残る | [必須から外して戻した例](screenshots/1440-compare.png) | [未指定から加えた例](screenshots/390-compare.png) |
| 完了後は振り返りを開ける | [完了](screenshots/1440-completed.png) | [完了](screenshots/390-completed.png) |
| 3件の結果を開いても保存文字列は変化しない | [早期マージ後に保留](screenshots/1440-reflection.png) | [直接依頼後にマージ](screenshots/390-reflection.png) |

[保存に失敗した画面](screenshots/390-warning.png)では未保存と伝えます。次の有効な操作で試行全体の保存を再試行します。最終判断の書き込みが失敗した場合は、復習を続けても再保存しません。ページを離れると未保存分が失われます。

## 2026年12月20日の検査結果

[この時点の実行出力の抜粋](progress-results.txt)

| 検査 | 実測 |
| --- | --- |
| [MCProgress](../../src/lib/Progress.model/MCProgress.cfg) | `PASS`。11条件、固有4,491状態、生成153,280、深さ26、未探索0 |
| [ProgressSpots](../../src/lib/Progress.model/ProgressSpots.tla) | `PASS`。4例、固有62状態、生成993、深さ13、未探索0 |
| [故障注入](../../src/lib/Progress.model/negative.mjs) | 一時モデルの故障14件と具体例の期待結果の反転4件すべてで指定した条件の `COUNTEREXAMPLE` を検出。CLI 終了1、TLC 終了12 |
| [実装との照合](../../src/lib/Progress.model/crosscheck/) | 固定シード `phase4b`。62状態 × 16操作 × 保存成否の1,984列、読み込み拒否や別タブを含む61列、各16操作の追加100列。計2,145列で不一致0、実行エラー0。`progress.ts` の行カバレッジ約98% |
| 自動変異検査 | `SPEC QUALITY PASS`（計画段階）。仕様66候補中54件、モデル70候補中52件を検出。判定不能は各12件と18件。判定可能な候補で生き残ったものは各0件 |
| 演習のモデルの再検査 | 両設定が各62状態で `PASS`。反例10件、1,092列で不一致0。`spec-quality --phase plan` は `PASS` |
| アプリ | 型検査のエラー、警告、ヒント各0。単体37件、ビルド後20件、Chromium 10件成功。静的3ページをビルド |
| 計画 | 既存3件と追加2件で `plan check` 成功。計画の構成・出典・例の検査。2モジュールの計画と調査記録は各4索引・5操作。ローカルリンク切れ、孤立文書、操作の重複・欠落は各0件 |

## どの故障を検出したか

[演習のモデル](review.md) の `Review.tla` と `ReviewSpec.tla` を相対リンクで再利用しました。受理する操作を決める [advance](../../src/lib/review.ts) は変更していません。完了後の選び直しは[保存側](../../src/lib/progress.ts)でも拒否します。

| 一時コピーに入れた故障 | 違反を検出した条件 |
| --- | --- |
| 復元時に回答を上書きする、2回切り替えると未比較に戻す | `RoundTrip` 2件 |
| 比較前の修正を受理、照合例を読まずに判断、不正な列の後に操作を足すと受理 | `RejectInvalid` 3件 |
| 振り返りで選び直せる | `ReadOnly` 1件 |
| やり直しても保存列を残す、やり直しを無視する | `FreshAttempt` 2件 |
| 旧タブの書き込みを許す、旧タブと認識しない、保存できなくてもリセットする | `ResetBarrier` 3件 |
| 保存失敗時にも記録を書き換える、初回の読み取り不能時に進めなくする | `FailureSafety` 2件 |
| 保存に成功しても未保存とする | `CommitForward` 1件 |

例えば、2回の切り替えを削る故障では `send → required → confirm → pass → toggle → toggle` の後、画面の `mode` は `compare` なのに、保存候補の列が `pass` で終わります。再生すると `first` に戻るため、修正できるはずの学習者がもう一度比較を求められます。3回を1回にまとめる方式ではこの差を保てます。

## レビューと保証範囲

- 初回の独立レビューでは、読み取り不能時の停止、不正な接頭部分の見逃し、別タブのやり直しを検知しない故障、保存成功時の誤った状態の4件が検査を通りました。条件を追加して同じ故障を再検査し、4件とも反例を確認しました。画面のレビューで見つかった、他のタブでやり直しても古い画面に「保存済み」が残る問題も修正し、[ブラウザテスト](../../tests/browser-progress.mjs)に加えました。
- 自動変異検査で、実測した結果に一致するかだけを調べる方法では、ほかの結果も許す誤りを見逃しました。矛盾した保存値を使う条件、別の遷移先の拒否、初期状態、復元可能な最長列との一致を追加しました。比較が一段階にしか現れないことを利用してモデルでは比較操作の数を調べ、実装では直前の2操作を調べます。式の括弧も整理したため、修正前後で変異候補の集合は異なります。判定不能な変異は検出数に入れません。
- 最終版は独立したレビュー担当2名がそれぞれ両設定を再検査し、同じ状態数で `PASS`。別シード `review-final-20261220` で137列を生成した照合でも、境界2,045列を含めて2,182列で不一致・実行エラーは0件でした。
- TLC は1画面、1件の保存列、外部からのやり直しを扱います。操作に公平性は仮定せず、探索の深さ制限、状態制約、対称性の指定はありません。利用者が必ず完了することや読了・理解は保証しません。
- モデルでは操作列への変換が済んでおり、各有効列に不正な1手を付加した場合と、その後にさらに1手追加した場合を検査します。JSON・形式の版・ID・例外は[実装テスト](../../tests/progress.test.mjs)で調べます。正しい形式と順序で作られた偽の履歴は区別できません。
- 原文の照合と書き込みを1操作とみなし、更新 ID が衝突しないことを仮定します。Web Locks を使える場合に協調するタブの書き込みを直列化します。ロックなしで照合と書き込みの間に発生する競合、ブラウザによるデータの消去、端末間の同期は範囲外です。初回の読み取りができない場合は、この画面だけでやり直し、以前の保存記録には触れません。
- [再生テスト](../../research/lib/progress/update_progress.md#proof-strategy)では、実測の遷移に加え、4項目を1つずつ変えた別の結果もモデルが許してしまわないかを調べます。長い列を再読み込みする場面の別結果の検査は再帰の展開で長時間化し、途中停止した試行は集計から除外しました。別結果の検査は再読み込みに限り0〜1手に限定し、実測結果との一致は全長で再検査しました。
- Chromium の画面幅とタッチ操作を使った確認です。スマートフォン実機、他のブラウザ、実際にページが履歴キャッシュから復元された場合の動作は未確認です。
- **2計画とも `draft` です。** 独立に作業した担当も全員 GPT 系です。[PDD Kit 0.0.13 の条件](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/pdd-kit-manual/SKILL.md#choose-review-models)である、著者とも互いとも異なる2系統による同一回の承認と、人による計画の意図確認は未達です。`ready to prove`、`approved`、`pdd-prove`、`proved` には進んでいません。TypeScript や DOM の形式証明は行っていません。

</details>

## 再現手順

[開発用ツールの初回導入](review.md#初回の導入)に従い、[PDD Kit 0.0.13](https://github.com/githubnext/pdd-kit/releases/tag/0.0.13) と TLA+ ツールを用意します。macOS の arm64 環境、Node.js 24.21.0、npm 11.19.0、TLC 2.19、tla2tools.jar 1.7.4、Temurin 21.0.13.1+2、Playwright 1.66.1 で実行しました。

リポジトリのルートで、相対シンボリックリンクが有効な状態で実行します。TLC には Java のローカル待受が必要です。

```bash
set -eu
npm ci
npx playwright install --only-shell chromium
pdd-kit --version
pdd-kit tool tla ready
pdd-kit tool backend --name Progress --subject protocol --backend tla src/lib/progress.ts::updateProgress
pdd-kit tool tla knowledge src/lib/Progress.model/Progress.tla
pdd-kit tool plan check plans/lib/progress/read_progress.md plans/lib/progress/update_progress.md
npm run test:model -- --quality
npm run test:progress -- --quality
npm run check
npm test
npm run build
npm run test:built
npm run test:browser
```

[検査スクリプト](../../tests/progress-model.sh)の `--quality` を外すと、自動変異と品質判定を省略できます。冒頭の `Reports` がログと JSON の出力先です。通常の2設定は終了0と `PASS` と未探索0が必要です。故障注入では `ERROR` や `UNCHECKED` を反例として扱いません。照合の件数、エラー、不一致は JSON でも検査します。撮影を再現する場合はビルド後に `PROGRESS_SCREENSHOTS="$(mktemp -d)" npm run test:browser` を実行します。
