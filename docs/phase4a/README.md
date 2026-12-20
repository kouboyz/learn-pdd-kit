# Phase 4-A　演習の状態遷移を検証する

**最初の回答が「必ず許可する」なら、そのまま修正に進んでよいでしょうか。** 教材の狙いは、全員拒否の判定を固定して、仕様の違いだけで反例が見えるようになることを確かめることです。一度条件を外し、比較してから元に戻す必要があります。

```mermaid
flowchart TD
  A["必須と回答して予想"] --> B["条件を外して比較"] --> C["必須に戻す"]
  D["未指定と回答して予想"] --> E["必須を加えて比較"]
  C --> F["両条件のまま判定を修正"]
  E --> F
  F --> G["模擬 PR"]
  G -->|先にマージ| H["未確認の説明"] --> I["照合テストを依頼"]
  G -->|直接| I
  I --> J["2例を確認"] --> K["マージまたは保留"] --> L["振り返り"]
```

どちらの回答からでも同じ強い条件で修正し、最終判断の前に照合例を確認します。

**2026年12月20日の結果**　TLC が調べた62状態で違反と行き止まりは見つかりませんでした。実装との照合でも不一致は0件です。対象は [`main` の `3c0ee62` にある演習](https://github.com/kouboyz/learn-pdd-kit/blob/3c0ee623ff390da6ba393f0d7286526a90abf816/src/lib/review.ts#L1-L97)です。教材内のログイン判定とは別のモデルです。**TypeScript 実装の形式証明は行っていません。計画は `draft` です。**

[検証計画](../../plans/__plan__.md) · [調査記録](../../research/__research__.md) · [操作と状態の対応表](../../research/lib/review/advance.md) · [モデル一式](../../src/lib/Review.model/) · [実行出力と反例の抜粋](results.txt)

## 何を仕様にしたか

[教材の目標](../vision.md)と[Phase 3 の記録](../phase3/README.md)を読み、役割を分けました。仕様担当は実装と既存テストを読まずに、教材・文面・画面例から必須の経験と具体例を抽出しました。翻訳担当には検査する性質を渡さず、既存関数を [Review.tla](../../src/lib/Review.model/Review.tla) に写しました。別担当が実装の操作列を記録し、主担当が意図を [ReviewSpec.tla](../../src/lib/Review.model/ReviewSpec.tla) にまとめ、両者を結びました。

| 学習者に必要なこと | 検査した条件 |
| --- | --- |
| 最初の回答と予想を振り返れる | `KeepChoices` が同じ試行で実際に受理した回答・予想と照合。比較用の条件は別に持つ |
| 弱い仕様と強い仕様を比較してから修正する | `RepairOrder`、`StageActions`、[`canFix`](../../plans/lib/review/can_fix.md) が比較済みかつ必須で未修正のときだけ修正を許す。[`visibleRecords`](../../plans/lib/review/visible_records.md) の記録の順序も確認 |
| 模擬テストを確認してから判断する | `DecisionOrder` と `StageActions` が両経路で `ask` → `read` を要求。先にマージを試した記録と最終判断を区別 |
| どちらの回答からでも完了できる | `CanFinish` が回答・予想・依頼経路・判断の全16通りで、選び直しなしに振り返りへ着く操作列を確認 |
| やり直すと前回の情報が残らない | `CleanStart` が振り返りからの `restart` で依頼だけに、回答後の `reconsider` で質問だけに戻ることを確認 |

[`advance` の計画](../../plans/lib/review/advance.md)には成功例と拒否例を併記しました。公式テンプレートの見出しとコードから引用する条件名は英語です。

## 実行結果と見つかった問題

| 検査 | 実測結果 |
| --- | --- |
| [MCReview.cfg](../../src/lib/Review.model/MCReview.cfg) と [ReviewSpots.cfg](../../src/lib/Review.model/ReviewSpots.cfg) | 各 `PASS`、CLI・TLC ともに終了0。生成142、固有62、深さ13、未探索0。状態制約、対称性、深さ制限、公平性の追加なし。デッドロック検出は有効 |
| [TypeScript との照合](../../src/lib/Review.model/crosscheck/) | 到達62状態 × 16操作の992組。141組で変化し、851組は同じオブジェクトを返した。さらに `phase4a` をシードに各32操作の100列を生成。合計1,092列で不一致0、実行エラー0、`review.ts` の行カバレッジ100% |
| 自動変異と `spec-quality --phase plan` | `SPEC QUALITY PASS`。仕様83候補中65件、モデル69候補中46件を検出。残る18件と23件は解析不能などで判定対象外。判定できた候補の生き残りは両方0件 |
| 既存の検査 | `npm run check` でエラー・警告・ヒント0、`npm test` 30件、`npm run build` 静的3ページ、`npm run test:built` 20件、`npm run test:browser` 2件が成功。ブラウザ検査の対象は既存ハンズオン |

**今回の範囲で既存実装の不具合は見つかりませんでした。** 検査方法には初回に見逃しがありました。正しい状態だけを入力すると、予想を照合する条件を削っても合格しました。実装の経路を再生するだけでは、同じ入力が別の遷移先も許す変異が残りました。そこで履歴を欠落させた例や状態と履歴が矛盾する例を加え、観測した他の状態への遷移も調べました。論理式の先頭の記号だけが変わる候補は、同値と自己認定せず式のまとまりを明示し、全候補を再生成しました。

### 一時モデルの反例を読む

[故障を入れるスクリプト](../../src/lib/Review.model/negative.mjs)は、毎回作り直した一時コピーだけを変えます。次の5件で期待した `COUNTEREXAMPLE` を検出しました。いずれも PDD Kit は終了1、TLC は終了12です。

| 変えた動作 | 反例の読み方 |
| --- | --- |
| 比較時に最初の回答も書き換える | `send → required → confirm → pass → toggle` で履歴は `required` のまま、`initialIntent` が `unspecified` に変化。`KeepChoices` 違反 |
| 必須であれば比較前でも修正を許す | `send → required → confirm → pass` で `first` のまま `fix` が利用可能になり、`StageActions` 違反。実際に修正する前に検出 |
| 依頼だけで最終判断に進める | `send → unspecified → confirm → pass → toggle → fix → review → ask` で `read` のない `decide` に到達。`DecisionOrder` 違反 |
| やり直しても回答を残す | 未指定・合格予想・直接依頼・マージの振り返りで、`restart` の戻り値に回答が残る。`CleanStart` 違反 |
| 必須・違反予想・直接依頼・保留の経路を閉じる | `CanFinish` 違反。初期状態で全16経路を計算するため、反例は初期状態だけ |

さらに[具体例5件](../../src/lib/Review.model/ReviewSpots.tla)の前提を保ち、期待する結果だけを1件ずつ否定しました。5件すべてで対応する反例を得ました。これで例の開始場面に実際に到達できることも分かります。

### レビューの状態と保証の境界

- [公式の計画手順](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/pdd-plan/SKILL.md)に沿って3関数の計画と調査記録を作成し、`pdd-kit tool plan check` は3件とも終了0。これは書式、出典やテスト名などの検査です。
- 執筆・翻訳・再生とは別のサブエージェント2名で、モデルと計画を2回レビューしました。最終版の両設定は各担当の再実行でも `PASS`。別シード（`review-independent-20261220` で追加123列、`independent-review-20261220` で追加100列）でもそれぞれ不一致0。16操作を個別に無効と仮定する検査では、全16操作に有効な場面が見つかりました。レビューを受け、修正できるのは未修正のときだけであることと、初回の実行場所を明記しました。
- 全担当が GPT 系です。[公式のレビュー条件](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/pdd-kit-manual/SKILL.md#choose-review-models)は、著者とも互いとも異なる2系統による同一回の承認です。**この要件と人による意図の確認は未達**。`ready to prove`、承認、[`pdd-prove`](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/pdd-prove/SKILL.md) の反証工程、`proved` の記録には進んでいません。
- 操作の入力は1人分です。`read` は2例をまとめて確認する1操作で、閲読や理解は判定できません。`reconsider` は関数では振り返りでも有効ですが、画面にはそのボタンがありません。無限に比較する利用者の完了も保証しません。
- モデル検査はこの有限モデルに対する結果です。実装の再生は翻訳の誤りを見つけるテストで、TypeScript の全実行に対する証明ではありません。DOM、永続化、壊れた復元値、複数タブ、実際の照合処理は未検証です。

## 手元で再現する

検証環境は macOS 27.0.1 arm64、Node.js 24.21.0、npm 11.19.0、GitHub CLI 2.102.0、Codex CLI 0.162.1。[PDD Kit 0.0.13](https://github.com/githubnext/pdd-kit/releases/tag/0.0.13) が導入した tla2tools.jar 1.7.4、TLC 2.19、Temurin 21.0.13.1+2 を使いました。Phase 3 の教材で使う 0.0.12 は変更していません。

### 初回の導入

以下は初回からリポジトリのルートで実行してください。`ready` がこのプロジェクトに動作確認の結果を記録します。

macOS または Linux で Node.js 24.20 以上、npm、GitHub にサインインした `gh` とネット接続を用意します。[Codex 連携](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/codex/README.md)は Codex で計画を作る場合に使います。すでに同じ版を使える場合は再インストール不要です。

```bash
set -eu
gh auth status --hostname github.com
installer=$(mktemp)
curl -fsSL https://raw.githubusercontent.com/githubnext/pdd-kit/0.0.13/scripts/install.sh -o "$installer"
bash "$installer" --version 0.0.13 --minimal
export PATH="$HOME/.local/bin:$PATH"
pdd-kit --version
pdd-kit tool tla install
pdd-kit tool tla ready
```

今回の開発環境では、次の設定も行いました。プラグイン 0.0.13 の有効化、`pdd-kit` と `pldb` の登録、配布版とプラグイン側のスキル本文の一致を確認しました。このセッションではインストール済みのスキルを直接読み、CLI を実行しました。新しい Codex セッションでの自動起動や外部 MCP への接続は未確認です。プラグインを次回使う際は Codex を再起動してください。

```bash
pdd-kit setup --agents codex --dry-run
pdd-kit setup --agents codex
codex plugin list
codex mcp list
```

### リポジトリのルートで検査する

```bash
set -eu
npm ci
pdd-kit tool backend --name Review --subject state-machine --backend tla src/lib/review.ts::advance
pdd-kit tool tla knowledge src/lib/Review.model/Review.tla
pdd-kit tool plan check plans/lib/review/advance.md plans/lib/review/visible_records.md plans/lib/review/can_fix.md
npm run test:model -- --quality
```

[実行スクリプト](../../tests/review-model.sh)は [`tla` スキル](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/tla/SKILL.md)の配置規約に合わせ、通常の2設定、故障注入と期待結果の反転、再生、全変異候補、品質評価の順で検査します。`--quality` を外すと最後の自動変異と品質評価を省けます。冒頭の `Reports` に出る一時フォルダーにログと JSON を残します。通常のサイトビルドや配布物に検査ツールは含みません。

最初の2設定だけを個別に確かめるには、次を実行します。

```bash
pdd-kit tool tla tlc src/lib/Review.model/MCReview.tla
pdd-kit tool tla tlc src/lib/Review.model/ReviewSpots.tla
```

- 通常の検査では `PASS` と未探索0を確認します。`ERROR` や `UNCHECKED` は反例として数えません。今回も Java のローカル待受が禁止された環境では `SocketException`、TLC 終了255となり、待受可能な環境で再実行しました。
- `differential` は相違があっても終了0を返す場合があります。スクリプトは `diff.json` の件数と `errors`、`disagreements` も確認します。`replayed` は再生プログラムの最終行に出ます。CLI がその値を照合します。
- 通常の検査は `npm run check`、`npm test`、`npm run build`、`npm run test:built`、`npm run test:browser` の順です。[ブラウザの用意](../../README.md)も参照してください。

## Phase 4-B への提案

1. **何を復元してよいかを先に決める。** 例えば、初回の記録なのに選択中の条件が初回回答と異なる値は型に収まっても到達不能です。保存形式の版、値の欠損や改変時の扱いと、古い保存値を破棄するかを合意します。
2. **復元をモデルの操作に加える。** 正常な保存と復元で初回回答・予想・比較中の条件・経路・判断が保たれ、比較や `read` を飛び越せないことを調べます。やり直した直後に古い進捗が復活する故障も試します。
3. **保存先の失敗と復習の意味を切り分ける。** 書き込み失敗や複数タブでの競合、復習が元の記録を上書きしてよいかを決めます。決めた範囲でモデルに加え、実ブラウザの再読み込みもテストします。

この段階では進捗保存・復習機能を実装していません。
