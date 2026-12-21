# 演習の状態遷移を検証する

**Rust の `login` を証明できたら、すぐマージしてよいでしょうか。** 演習は、モデルの修正、同じ PR の判定関数の修正、外部照合の確認を別々の操作にしています。承認時に選んだ照合テストの範囲が最後の判断まで残ります。

```mermaid
flowchart TD
  A["回答し、照合の2例か3例を選んで計画を承認"] --> D["全員拒否の結果を予想"]
  D -->|必須| B["条件を外して比較"] --> C["必須に戻す"]
  D -->|未指定| E["必須を加えて比較"]
  C --> F["両条件のまま判定を修正"]
  E --> F
  F --> P["計画を更新し、login の証明を依頼"]
  P --> N["一致時の条件で証明が失敗"] --> O["条件を保ち、返す値を修正"]
  O --> J["証明と単体テストを再確認"] --> G["PR #12 に戻る"]
  G -->|先にマージ| H["照合の仮定を指摘"] --> I["照合テストを依頼"]
  G -->|直接| I
  I --> M["計画した照合テストをシミュレーション"] --> K["検証レポートでマージか保留を判断"] --> L["振り返り"]
```

## Rust の判定を修正する演習の検査（2026年12月22日）

[実装例](../examples/rust/src/lib.rs#L9-L17)から[画面の差分](../../src/data/loginCode.ts)を生成します。[Verus と単体テストの再実行記録](../examples/rust/replay-0.0.13.md)はこの関数が対象です。判定を直した後に、照合が誤って一致を返すと誰を許可するか考えます。

| 場面 | 画面例 |
| --- | --- |
| AI が書いたテストが通った PR のレビューを引き受ける | [導入・PC](screenshots/rust-login/1440-intro.png) · [導入・スマホ](screenshots/rust-login/390-intro.png) |
| テストが確かめた範囲を読み、検証を始める | [PR #12](screenshots/rust-login/390-pr.png) · [検証計画](screenshots/rust-login/1440-plan.png) |
| 失敗した条件を保ち、返す値だけを修正 | [証明失敗](screenshots/rust-login/390-mismatch.png) · [Rust の差分](screenshots/rust-login/1440-patch.png) · [再検証](screenshots/rust-login/390-rechecked.png) |
| 外部の照合を試し、レポートを読む | [照合テスト](screenshots/rust-login/390-extra.png) · [PC](screenshots/rust-login/1440-report.png) · [スマホ](screenshots/rust-login/390-report-extra.png) |

[計画](../../plans/lib/review/advance.md)と[調査記録](../../research/lib/review/advance.md)に基づいて `npm run test:model -- --quality` を実行しました。

- `MCReview` と `ReviewSpots` は各160状態、生成358、深さ17、未探索0で `PASS`。回答、テストの範囲、予想、依頼経路、最終判断の32通りで完了を確認しました。
- 160状態 × 21操作と生成100列の計3,460列を TypeScript で再生し、不一致と実行エラーは0件でした。故障注入と具体例の反転で16件の反例も確認しました。
- 最初の変異検査で、照合テストの依頼前にテストコードを表示できてしまう変更を見逃しました。依頼の履歴を保ったまま画面だけ進める拒否例を追加しました。再検査は `SPEC QUALITY PASS`。判定できた変異は仕様79件、モデル58件を全件検出し、判定不能は順に26件、28件です。
- 入口の文言変更後、単体72件、ビルド後26件、Chromium 28件が成功。PC（1440px）とスマホ（320〜430pxの7種類）で表示を確認しました。通常の経路は14〜16操作です。約5分は目安で、学習者の所要時間は未計測です。
- [演習用の外部照合テスト](../../src/data/mergeReview.ts)は一時フォルダーで、大文字小文字を無視する代役を使って `rustc --test` でも確認しました。基本2件が成功し、追加した `capital` だけ失敗しました。実際の外部サービスは呼んでいません。

`ec88339` に出典を固定し、演習3件と進捗2件の計画が `pdd-kit tool plan check` に合格しました。演習と[進捗](progress.md)の有限モデルを検査しています。TypeScript 実装の形式証明、ログインモデルと Rust の対応の証明、実サービスの検証は含みません。計画は必要なレビューと人による確認を終えるまで `draft` のままです。

<details>
<summary>旧版の検査結果（JavaScript の模擬 PR）</summary>

## テスト範囲を選ぶ演習の検査（2026年12月22日）

**判定を直しても、照合の失敗は消えません。** 基本の2例では表に出ない誤りを、先頭だけ大文字の入力で検出する模擬例です。PR の JavaScript をモデルと比べる模擬テストと、[教材の Rust 関数を Verus で直接検証した記録](../examples/rust/replay-0.0.13.md)を区別しています。

| 場面 | 画面例 |
| --- | --- |
| テストの範囲を選び、検証計画を承認 | [PC](screenshots/login-ide/1440-plan.png) · [モバイル](screenshots/login-ide/390-plan.png) |
| 照合の失敗、修正前の差分、修正後の判定 | [照合テスト](screenshots/login-ide/390-extra.png) · [修正前](screenshots/login-ide/1440-mismatch.png) · [再検査](screenshots/login-ide/390-rechecked-extra.png) |
| 同じ失敗を検証レポートで確認 | [PC](screenshots/login-ide/1440-report.png) · [モバイル](screenshots/login-ide/390-report-extra.png) |

`2d6d949` での検査を `npm run test:model -- --quality` で再現できます。[計画](../../plans/lib/review/advance.md)と[調査記録](../../research/lib/review/advance.md)に検査した性質と例をまとめています。

- `MCReview` と `ReviewSpots` は各184状態、生成406、深さ17、未探索0で `PASS`。回答・照合の範囲・予想・テストの依頼経路・最終判断の32通りで完了経路を確認しました。
- TypeScript での184状態 × 21操作と追加100列の計3,964列を再生し、不一致と実行エラーは0件でした。
- 一時コピーへの故障注入と具体例の反転で16件の反例を確認しました。計画段階の `SPEC QUALITY PASS`。判定可能な変異は仕様80件、モデル58件を全件検出し、判定不能な25件と28件は集計から除きました。
- 単体64件、ビルド後25件、Chromium 26件が成功。両方のテスト範囲でモバイル幅320〜430pxの7種類を確認しました。通常は依頼から最終判断まで14〜16操作です。約5分は目安で、実際の学習時間は未計測です。

演習と[進捗保存](progress.md)の5計画は `plan check` に合格しました。異なるモデル系統の承認と人による確認を終えていないため、計画は `draft` です。有限モデルの検査と操作列の再生によって TypeScript の正しさを形式証明したわけではありません。

</details>

<details>
<summary>以前の検査結果（2026年12月20〜21日）</summary>

**2026年12月21日の再検査（差分テスト追加後）**　[この変更](https://github.com/kouboyz/learn-pdd-kit/commit/fe349e7cc3997740195f936fcd3db229fa8847e3)で `npm run test:model -- --quality` を実行しました。

- 両設定とも生成206、固有94、深さ17、未探索0。94状態 × 20操作と生成100列の計1,980列で、TypeScript との不一致は0件でした。
- 仕様の変異95件中73件、モデルの変異85件中58件を検出しました。判定対象外はそれぞれ22件と27件です。
- [導入と計画の承認](screenshots/390-intro-plan.png)から[実装の修正と再検査](screenshots/390-compare-login.png)、[レポート](screenshots/390-login-report.png)までをブラウザで確認しました。TLC の対象は演習の進行です。教材内のログイン実装や画面の正しさを証明したものではありません。

### 照合テストを追加した時点の記録

**2026年12月21日**　[演習5の追加](https://github.com/kouboyz/learn-pdd-kit/commit/adb34c4ef78ca268d496f2b6014f932c45be265e)で、テストコードの作成依頼、模擬実行、結果の確認を別の操作にしました。両経路とも結果を確認するまで最終判断に進めません。

- `npm run test:model -- --quality` で両設定とも生成158、固有70、深さ14、未探索0。到達70状態 × 17操作と追加100列の計1,290列で TypeScript との不一致は0件でした。
- 仕様の変異86件中67件、モデルの変異73件中49件を検出しました。残りの19件と24件は判定対象外です。TLC は画面操作の順序を検査し、教材で表示するテストコードや照合関数は検査していません。
- [スマホ縦表示](https://github.com/kouboyz/learn-pdd-kit/blob/94402fadb9f3a741f3d976c2aed6dc6f3977b5e4/docs/verification/screenshots/390-matching-tests.png)と[PC表示](screenshots/1440-matching-tests.png)で同じテストコードを示します。テストコードを見直しても進捗は変わりません。[保存と再開の検査](progress.md)も別に実施しました。

## 変更前の検証記録

**2026年12月20日の結果**　TLC が調べた62状態で違反と行き止まりは見つかりませんでした。実装との照合でも不一致は0件です。対象は [`main` の `3c0ee62` にある演習](https://github.com/kouboyz/learn-pdd-kit/blob/3c0ee623ff390da6ba393f0d7286526a90abf816/src/lib/review.ts#L1-L97)です。教材内のログイン判定とは別のモデルです。**TypeScript 実装の形式証明は行っていません。計画は `draft` です。**

[検証計画](../../plans/__plan__.md) · [調査記録](../../research/__research__.md) · [操作と状態の対応表](../../research/lib/review/advance.md) · [モデル一式](../../src/lib/Review.model/) · [実行出力と反例の抜粋](review-results.txt)

## 何を仕様にしたか

[教材の目標](../vision.md)と[ログイン判定の検証例](../examples/README.md)を読み、役割を分けました。仕様担当は実装と既存テストを読まずに、教材・文面・画面例から必須の経験と具体例を抽出しました。翻訳担当には検査する性質を渡さず、既存関数を [Review.tla](../../src/lib/Review.model/Review.tla) に写しました。別担当が実装の操作列を記録し、主担当が意図を [ReviewSpec.tla](../../src/lib/Review.model/ReviewSpec.tla) にまとめ、両者を結びました。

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

</details>

## 手元で再現する

検証環境は macOS 27.0.1 arm64、Node.js 24.21.0、npm 11.19.0、GitHub CLI 2.102.0、Codex CLI 0.162.1。[PDD Kit 0.0.13](https://github.com/githubnext/pdd-kit/releases/tag/0.0.13) が導入した tla2tools.jar 1.7.4、TLC 2.19、Temurin 21.0.13.1+2 を使いました。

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

[実行スクリプト](../../tests/review-model.sh)は最初に[ハンズオンの3つの設定](../examples/login/README.md)で教材の検査結果を再現し、`login.log` に記録します。その後、[`tla` スキル](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/tla/SKILL.md)の配置規約に合わせ、通常の2設定、故障注入と期待結果の反転、再生、全変異候補、品質評価の順で検査します。`--quality` を外すと最後の自動変異と品質評価を省けます。冒頭の `Reports` に出る一時フォルダーにログと JSON を残します。通常のサイトビルドや配布物に検査ツールは含みません。

最初の2設定だけを個別に確かめるには、次を実行します。

```bash
pdd-kit tool tla tlc src/lib/Review.model/MCReview.tla
pdd-kit tool tla tlc src/lib/Review.model/ReviewSpots.tla
```

- 通常の検査では `PASS` と未探索0を確認します。`ERROR` や `UNCHECKED` は反例として数えません。今回も Java のローカル待受が禁止された環境では `SocketException`、TLC 終了255となり、待受可能な環境で再実行しました。
- `differential` は相違があっても終了0を返す場合があります。スクリプトは `diff.json` の件数と `errors`、`disagreements` も確認します。`replayed` は再生プログラムの最終行に出ます。CLI がその値を照合します。
- 通常の検査は `npm run check`、`npm test`、`npm run build`、`npm run test:built`、`npm run test:browser` の順です。[ブラウザの用意](../development.md#静的サイトをビルドして確認する)も参照してください。

中断や再開を含む操作は、[進捗の保存と復習](progress.md)で検査しています。
