# TypeScript のログイン判定を LemmaScript で証明する

📖 **公式例をアレンジ** · [PDD Kit公式のログイン例](https://githubnext.com/projects/pdd-kit/#introducing-pdd-kit)

「違えば拒否」に「正しければ許可」を加えると、真偽値で受け取った照合結果が、そのまま返すべき値になります。[判定](sample/login.ts)の条件は `//@ ensures \result === passwordMatches`。入力が `true` のときの許可も要求するため、全員拒否はこの条件を満たせません。

**[実際の依頼と応答を読む](dialogue.md)**　人が判断するのは、一致時の扱い、外部照合を前提にしてよいか、証明が通らないときに何を直すかです。

## どこまで実行したか

2026年12月20日に PDD Kit 0.0.12 で行った実験です。下の手順では 0.0.13 を使います。

- **計画**　Codex サブエージェントが [Codex 用スキル](https://github.com/githubnext/pdd-kit/tree/0.0.12/apps/codex/.plugin-root/skills) を読み、CLI を実行しました。学習者役も Codex です。`pdd-plan` と `pdd-prove` はエージェント向けの手順です。新規セッションでの自動起動は試していません。[プラグインの登録確認](../codex.md)は別の実験です。
- **計画の承認前で停止**　`pdd-kit tool progress record canLogin` で `plan.intent` → `plan.backend --backend lemmascript` → `plan.spec` → `plan.check` を記録しました。実装前は `//@ extern` で関数を仮置きし、仕様から2つの具体例を導く Lean の証明をビルドできました。計画内のローカルリンク4件は `plan check` に拒否されました。後で完成版のコミットにリンクした[教材用ドラフト](sample/plans/canLogin.md)が書式検査に合格しました。下の追試はこの版です。
- **単体での実装と証明**　[公式手順](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/pdd-kit-manual/SKILL.md#choose-the-path)が示す小さな純粋関数の直接検証（inline）を別の作業場で実施。`//@ extern` を外し、実装・証明・意図的な変更・修正まで試しました。正式な [計画レビュー](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/pdd-plan/SKILL.md#5-get-independent-review) に必要な、作者と異なる2系統のモデルを使えなかったため、[pdd-prove](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/pdd-prove/SKILL.md) の開始条件を満たしていません。`ready to prove`、`approved`、`proved` は記録していません。

## 手元で追試する

macOS 用の手順です。[PDD Kit 0.0.13](https://github.com/githubnext/pdd-kit/blob/0.0.13/docs/getting-started/installation.md) には Node.js 24.20 以上が必要です。

Git、curl、npm、ネット接続と、今回の環境では GitHub にサインイン済みの `gh` が必要でした。先に `gh auth status` で確認します。既存の GitHub CLI 設定は検証器の導入時だけ参照します。依存物は一時領域に取得し、既存アプリの設定やパッケージは変えません。

リポジトリのルートで `/bin/bash --noprofile --norc` を起動し、以下を同じシェルで進めます。想定外のエラーでシェルが終了した場合は、後続の手順に進まず、原因を確認してから新しいシェルでやり直してください。

### 1. 隔離したコピーに導入する

~~~bash
set -eu
sample="$PWD/docs/examples/typescript/sample"
lab=$(mktemp -d /private/tmp/login-ts.XXXXXXXX)
echo "$lab"
ghdir=${GH_CONFIG_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/gh}
unset GH_CONFIG_DIR PDD_KIT_TOOLS_HOME PDD_KIT_LSC_HOME
export HOME="$lab/home" TMPDIR="$lab/tmp"
export XDG_CONFIG_HOME="$HOME/.config" XDG_CACHE_HOME="$HOME/.cache"
export XDG_DATA_HOME="$HOME/.local/share" XDG_STATE_HOME="$HOME/.local/state"
export ELAN_HOME="$HOME/.elan" PATH="$HOME/.local/bin:$PATH"
mkdir -p "$HOME" "$TMPDIR" "$lab/project"
cd "$lab"
curl -fsSL https://raw.githubusercontent.com/githubnext/pdd-kit/0.0.13/scripts/install.sh -o install.sh
bash install.sh --version 0.0.13 --minimal
pdd-kit --version
cp -R "$sample"/. project/
cd project
cp login.test.ts.in login.test.ts
git init -q
git add .
GH_CONFIG_DIR="$ghdir" pdd-kit tool lemmascript install
env_lines="$("$HOME/.local/bin/pdd-kit" tool env)"
test -n "$env_lines"
eval "$env_lines"
lsc version
pdd-kit tool backend login.ts login.test.ts
pdd-kit tool plan check plans/canLogin.md
~~~

`--minimal` は CLI のみを導入します。`git add .` で新しい作業場のファイルを追跡対象にするのは、検証器が `git ls-files` で Lake の設定や関連ファイルを探すためです。`.in` はアプリ側の型検査にテストが混ざらないように付けています。`lemmascript, in place` と版番号を確認し、`plan check` の終了0は書式の確認として読みます。

### 2. 判定と具体例を検証する

~~~bash
lsc gen --backend=lean login.ts
lsc gen --backend=lean login.test.ts
git add login.*.lean
pdd-kit tool lemmascript ready
pdd-kit tool lemmascript trust login.ts login.test.ts
node --test login.test.ts
~~~

`lsc gen` は [判定](sample/login.ts)と[具体例](sample/login.test.ts.in)から、それぞれ `*.types.lean` と `*.def.lean` を作ります。生成物は編集しません。`ready` でビルドし、`trust` で [本体の証明](sample/login.proof.lean) と [具体例の証明](sample/login.test.proof.lean) を一緒に監査します。`node --test` は TypeScript を実行して実際の値を調べます。単独の `tsc` による型検査は行っていません。

### 3. 仕様を保ち、全員拒否を試す

最初の検証が成功したら、変更後にどのテストが失敗するか予想してください。この段階では最後の2コマンドがそれぞれ終了1になるので、途中で止めずに個別に実行します。

~~~bash
sed -i '' 's/return passwordMatches;/return false;/' login.ts
lsc gen --backend=lean login.ts
lsc gen --backend=lean login.test.ts
git diff
pdd-kit tool lemmascript trust login.ts login.test.ts || echo "trust exit $?"
node --test login.test.ts || echo "node exit $?"
~~~

`git diff` で `login.ts` と生成された `login.types.lean` の返り値だけが変わったことを確認します。**変更ごとに Lean を再生成**してください。古い生成物をビルドしても変更後の挙動は確認できません。

### 4. 本体だけを直す

~~~bash
sed -i '' 's/return false;/return passwordMatches;/' login.ts
lsc gen --backend=lean login.ts
lsc gen --backend=lean login.test.ts
git diff --exit-code
pdd-kit tool lemmascript ready
pdd-kit tool lemmascript trust login.ts login.test.ts
node --test login.test.ts
~~~

差分がなくなり、両方の検査が成功することを確かめます。

<details>
<summary>補足　実装を自動で書き換える検査が失敗した理由を確認する</summary>

手で入れたバグと同じ変更を自動で試せるでしょうか。次のコマンドでは、変更候補が0件のため `quality exit 1` になりました。この結果を、バグを入れたときの証明失敗とは区別します。

~~~bash
pdd-kit tool lemmascript mutate --kind code --work "$lab/mutations" \
  --out "$lab/code.json" --input login.ts --input login.proof.lean \
  --input login.test.ts --input login.test.proof.lean login.ts
pdd-kit tool lemmascript spec-quality --unit canLogin --phase prove \
  --report "$lab/code.json" --spec login.ts --proof login.proof.lean \
  --source login.ts --scratch "$lab" || echo "quality exit $?"
~~~

</details>

終わったら `exit` で元のシェルに戻ります。最初に表示した一時ディレクトリは手元に残ります。

## 実測結果の読み方

PDD Kit 0.0.12、macOS 27.0.1 arm64、Node.js 26.11.1、npm 11.20.0、GitHub CLI 2.102.0、LemmaScript 0.6.19、Lean 4.34.0 での記録です。別の一時 HOME で Node.js 24.21.0、npm 11.19.0 でも検証器の取得から追試し、同じ成功・失敗・成功を確認しました。

各段階での1回分。`/usr/bin/time -p` の実時間を秒で示します。`trust` は初回と修正後が `ready` の直後、バグ時は事前ビルドなしです。ツールの初回取得 `pdd-kit tool lemmascript install` は112.63秒、`~/.pdd-kit/tools` は約4.1 GiB でした。CLI 自体の導入時間は含みません。

| 段階 | `trust` の終了値・実時間 | `node --test` の終了値・実時間 | 実際のテスト結果 |
| --- | --- | --- | --- |
| 照合結果を返す | 0・17.75秒 | 0・0.16秒 | 2件成功 |
| 全員拒否 | 1・7.30秒 | 1・0.20秒 | 不一致は成功、一致は失敗 |
| 照合結果に戻す | 0・17.46秒 | 0・0.17秒 | 2件成功 |

成功時の `trust` 出力の抜粋です。

~~~text
refuted    allowMismatch  login.test.ts:22  Lean doesn't prove it with its //@ skip off, as it must
refuted    rejectMatch  login.test.ts:29  Lean doesn't prove it with its //@ skip off, as it must
proven     canLogin  login.ts  «login.proof» proves canLogin.spec, the generated canLogin.spec_triple
trust account: justified
~~~

`pdd_spot` は仕様から導ける具体例です。`pdd_refute` は同じ入力に対する誤った答えで、通常のテスト実行から外し、監査時に検証器がそれを証明できないことを調べます。`pdd-kit tool lemmascript report login.ts login.test.ts --axioms` では具体例側が `canLogin_spec` を仮定していました。本体側は Lean 標準の3公理以外に依存しないと報告されました。呼び出し先も必ず `trust` に渡します。

全員拒否では `trust` が `UNPROVEN`、`trust account: 9 problem(s): read the lines above` を出力しました。冒頭に `proven` があっても、ビルド失敗で後続の監査ができていません。`ready` も再実行して確認したエラーの抜粋です。

~~~text
error: login.proof.lean:6:32: Type mismatch
  rfl
has type
  ?m.87 = ?m.87
but is expected to have type
  Pure.canLogin passwordMatches✝ = passwordMatches✝
~~~

同じ値だと示せなくなりました。どの入力が誤っていたかは、別に走らせた `allowMatch` の `false !== true` から分かります。引数が真偽値ならこの2例で入力を尽くします。照合自体の正しさ、外部サービスの障害、型に従わない呼び出し、LemmaScript の変換の正しさは保証に含まれません。

### 詰まりやすい点と未達の検査

- 未導入の状態で既存ファイルに `tool backend` を使うと、自動取得が始まり、一時 HOME では `gh isn't signed in to github.com here` で終了1でした。先に `GH_CONFIG_DIR` を指定して `tool lemmascript install` を実行します。
- `matches` がそのまま Lean に出力され、最小例で `unexpected token 'matches'; expected '_' or identifier` を確認しました。`passwordMatches` に名前を変え、判定の意味を維持しています。
- 計画時は `mutate --kind spec` が等号を不等号にした変更を1件生成し、具体例が検出しました。`spec-quality --phase plan` は `1 of 1 killed` で終了0。一方、実装の `return passwordMatches;` では `mutate --kind code` が `0 mutants of 0 sites` と出力し、`spec-quality --phase prove` は `SPEC QUALITY FAIL` で終了1でした。手で全員拒否を試した事実と、自動検査の成否を分けて評価します。
- 形式検証には [LemmaScript の手順](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/skills/core/lemmascript-typescript/SKILL.md)に従い、Lean の証明ファイルと Lake の設定が必要でした。TypeScript の経験を生かせる一方、ビルドエラーと反例の区別に補足が必要です。
