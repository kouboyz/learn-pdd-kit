# Rust のログイン判定を Verus で確かめる

📖 **公式例をアレンジ** · [PDD Kit公式のログイン例](https://githubnext.com/projects/pdd-kit/#introducing-pdd-kit)

「違えば拒否」だけなら、全員を拒否しても通ります。ここで判断するのは、**一致すれば必ず許可するか**です。実験では許可すると決め、Rust の [関数と契約](src/lib.rs#L9-L17) を同じファイルに置きました。

- 不一致なら拒否する。Verus では `!matches ==> !allowed` と書きます。
- 一致なら許可する。Verus では `matches ==> allowed` と書きます。

`==>` は「左が成り立つなら右も成り立つ」という約束です。関数はパスワード自体を受け取りません。検査できるのは照合後の真偽値から決める許可・拒否だけです。

入門演習の模擬 PR #12 は、[同じ関数](src/lib.rs#L9-L17)が全員を拒否するところから始まります。演習の差分はこのファイルから生成しています。[PDD Kit 0.0.13 の実行記録](replay-0.0.13.md)で修正前後を確認できます。外部照合の `tests/matching.rs` は模擬 PR にだけ登場します。

## Codex との対話記録

2026-12-20 の実験で、親の Codex が学習者を代行し、別の Codex エージェントが [公式の Codex 向けスキル](https://github.com/githubnext/pdd-kit/tree/0.0.12/apps/codex/.plugin-root/skills) をファイルから読み、PDD Kit 0.0.12 の CLI を操作しました。以下はその間に送受信した本文です。人間の被験者や、新たに起動した Codex CLI が自動選択したスキルの記録ではありません。

### 1. 依頼して、一致時の動作を決める

**学習者役**

> PDD Kit の pdd-plan を使って、ペットショップのログイン判定を Rust で作りたいです。パスワードが違えばログインを拒否してください。実装に進む前に、曖昧な点を私に確認してください。

**Codex**

> 登録済みの利用者を対象に、外部の照合は正常で結果も正しいと仮定します。Rust では「照合結果 → ログイン判定 → 許可・拒否」だけを扱います。不一致なら拒否します。一致したときは必ず許可しますか？ 拒否も認めると全員を拒否しても条件を満たすので、必ず許可する案を勧めます。

### 2. 仕様と証明範囲を読む

**学習者役**

> 正しければ必ず許可してください。登録済みの利用者だけを対象に、外部サービスは正常で照合結果は正しいと仮定します。照合結果を受け取って許可・拒否を返す部分だけに絞ってください。実装前に、日本語の仕様と証明する条件、確認できない範囲を見せてください。

**Codex**

> 仕様案は「照合結果 → login → 不一致なら拒否（!matches ==> !allowed）、一致なら許可（matches ==> allowed）」です。登録済みの利用者について真偽値の両方を対象にします。照合処理、サービスの稼働、セッション発行は証明の外です。plans/login.md の草案で、契約から期待値2件を導き、逆の期待値2件を拒否できました。実装はまだありません。コミット固定リンクと別系統のモデル2者によるレビューがないため、正式な計画は未承認です。この仕様でよければ、単一の純粋関数としてインラインで実装・検証しますか？

### 3. 証明する条件を承認し、実行結果と照らす

**学習者役**

> その2条件と範囲に同意します。pdd-prove がどこまで進めるかを確認してください。公式の計画が未承認ならその状態を保ち、隔離した教材用にこの小さな純粋関数を実装して、PDD Kit のバックエンドで直接証明を試してください。実装を動かす確認も分けて行い、結果と根拠を見せてください。

**Codex**

> 正式な pdd-prove は開始条件の確認で止まりました。計画は draft です。教材用に契約を維持し、仮の信頼指定を外して login の本体で matches を返しました。pdd-kit tool verus trust --crate . は終了0で login_decision::login を列挙し、本体側は 0 trusted or assumed item(s)、末尾は trust account: justified です。Verus は本体と例を合わせて 3 verified, 0 errors。別に cargo test --locked でも一致・不一致の2件が通りました。

### 4. 仕様を固定して意図的に壊す

**学習者役**

> 「正しければ許可」の条件を残したまま、判定の本体だけを一時的に全員拒否に変えてください。証明とテストを別々に実行し、どの入力で何が分かるかを示して、修正前に止まってください。

**Codex**

> 本体の1行だけを false に変更しました。PDD Kit の trust は終了1、Verus は終了101で src/lib.rs:14 の matches ==> allowed を postcondition not satisfied と報告しました。cargo test --locked は終了101で spot_mismatch は成功、spot_match は失敗です。テストと本体を読むと、照合が true なのに false を返します。Verus がこの入力値を表示したわけではありません。まだ修正していません。

### 5. 直す場所を決めて、マージ前の確認を残す

**学習者役**

> 一致した利用者まで拒否するのは意図に反します。仕様もテストも弱めず、実装だけを直してください。同じ証明とテストを再実行し、どこまで確認できて、何がマージの判断に残るかを教えてください。

**Codex**

> 本体だけを matches に戻し、変更前とファイルが同一であることを確かめました。trust は終了0、Verus は 3 verified, 0 errors、cargo test は2件成功です。pdd-kit tool verus report も verified login_decision::login を示しました。照合結果を正しく許可・拒否に反映することは両入力で確認できました。マージ前には、外部の照合自体が正しいこと、障害時の扱い、呼び出し側がこの戻り値を使うことの確認が残ります。正式な計画は draft のままです。

## 手元で 3 回実行する

完成したサンプルを一時領域にコピーし、PDD Kit 0.0.13 の CLI で対話の後半を試します。掲載した出力と所要時間は 0.0.12 での記録です。対話から始めたい場合は [Codex への導入](../codex.md) を参照し、別の空の作業場所で上の依頼から一つずつ進めてください。回答の文面や質問の順序は変わり得ます。

### 準備

macOS 用の手順です。Command Line Tools と [Node.js 24.20 以上](https://github.com/githubnext/pdd-kit/blob/0.0.13/docs/getting-started/installation.md) を用意します。実験では `gh` が github.com にサインイン済みであることが検証ツールの初回取得に必要でした。先に `gh auth status` を確認します。

リポジトリ直下で `/bin/bash --noprofile --norc` を起動し、以下を同じシェルで進めます。`PATH` は引き継ぐので、`node`、`npm`、`git`、`gh`、`curl` が使えることを確認します。既存の GitHub CLI の設定場所は Verus の導入時だけ指定します。ネット接続が必要です。

既存の Rust が `PATH` にあると `tool env` が同梱の Rust を選ばない場合があります。バージョンが異なるときは Rust を `PATH` に含まないシェルでやり直します。予期しないエラーでシェルが終了した場合は、原因を確かめてから新しいシェルで準備からやり直してください。

```bash
set -eu
src=$PWD/docs/examples/rust
lab=$(mktemp -d /private/tmp/learn-pdd.XXXXXXXX)
printf "%s\n" "$lab"
ghdir=${GH_CONFIG_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/gh}
unset GH_CONFIG_DIR RUSTUP_HOME RUSTUP_TOOLCHAIN PDD_KIT_TOOLS_HOME VERUS_Z3_PATH
export HOME="$lab/home" TMPDIR="$lab/tmp"
export XDG_CONFIG_HOME="$HOME/.config" XDG_CACHE_HOME="$HOME/.cache"
export XDG_DATA_HOME="$HOME/.local/share" XDG_STATE_HOME="$HOME/.local/state"
export CARGO_HOME="$HOME/.cargo" PATH="$HOME/.local/bin:$PATH"
mkdir -p "$HOME" "$TMPDIR" "$lab/login"
cp -R "$src"/Cargo.toml "$src"/Cargo.lock "$src"/src "$src"/plans "$src"/research "$lab/login/"
cd "$lab"
curl -fsSL https://raw.githubusercontent.com/githubnext/pdd-kit/0.0.13/scripts/install.sh -o install.sh
bash install.sh --minimal --version 0.0.13
pdd-kit --version
cd login
git init -q
git add Cargo.toml Cargo.lock src plans research
GH_CONFIG_DIR="$ghdir" pdd-kit tool verus install
env_lines=$("$HOME/.local/bin/pdd-kit" tool env)
test -n "$env_lines"
eval "$env_lines"
pinned=${PATH%%:*}
test "$(command -v verus)" = "$pinned/verus"
rustc -V
verus --version
pdd-kit tool verus ready
pdd-kit tool plan check plans/login.md
cargo fetch --locked
```

`ready` は Git が追跡する Cargo.toml を調べるため、一時領域でだけ Git に登録します。ツールは Verus 0.2026.11.29.f823b28、Rust 1.100.0、Z3 4.16.0 でした。配布版のインストーラを PDD Kit のソースツリー内で実行すると、ソースからの構築を試みました。上のようにツリーの外で実行します。

### 1 回目に判定と証明対象を確かめる

```bash
pdd-kit tool verus trust --crate .
pdd-kit tool verus report
cargo test --locked
```

`trust account: justified` に加えて、`report` の `verified login_decision::login` を確認します。テストは `2 passed`。CI 用の `trust-gate.mjs` がないという注記も出ます。この演習では CI は設定しません。

### 2 回目に失敗箇所を読む

```bash
git show :src/lib.rs > "$lab/original.rs"
sed 's/^    matches$/    false/' "$lab/original.rs" > src/lib.rs
git diff -- src/lib.rs
cargo test --locked spot_mismatch
pdd-kit tool verus trust --crate . || echo "trust exit $?"
cargo test --locked || echo "test exit $?"
```

差分は本体の 1 行だけです。最初は不一致のテストだけを実行して、全員拒否でも通ることを確かめます。続けて、下の抜粋と見比べてください。終了コードだけで判断せず、失敗した式とテスト名を確かめます。

```text
error: postcondition not satisfied
  --> src/lib.rs:14:9
14 |         matches ==> allowed,
16 |     false
```

```text
test spots::spot_mismatch ... ok
test spots::spot_match ... FAILED
```

### 3 回目に本体だけを戻す

```bash
cp "$lab/original.rs" src/lib.rs
git diff --exit-code -- src/lib.rs
pdd-kit tool verus trust --crate .
pdd-kit tool verus report
cargo test --locked
cargo build --locked
```

最初と同じ判定と成功結果を確認し、`exit` で子シェルを終了します。冒頭に表示した一時ディレクトリにはダウンロードしたツールとビルド結果が残ります。

## 計画と検証で実際に起きたこと

[公式の計画手順](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/codex/.plugin-root/skills/pdd-plan/SKILL.md) に沿い、`pdd-kit tool progress record login` で `plan.intent`、`plan.backend --backend verus`、`plan.spec`、`plan.check` を記録しました。これらは進捗の記録で、仕様や実装は Codex が書きました。

| 工程 | 作成したファイルと確認内容 |
| --- | --- |
| 準備 | Codex が最小の [Cargo.toml](Cargo.toml) と空の `src/lib.rs` を作成。`pdd-kit tool verus scaffold --crate .` が設定、`vstd`、[検証専用のモジュール](src/verus_specs.rs) とその宣言を追加。Cargo が [Cargo.lock](Cargo.lock) を生成。 |
| 仕様 | [src/lib.rs](src/lib.rs) に 2 条件と 2 組の正誤の例を記述。計画時だけ本体を `unimplemented!()` とし、`#[verifier::external_body]` と理由を記したコメントで本体を検査対象から外した。 |
| 計画 | Codex が [計画](plans/__plan__.md) と [調査](research/__research__.md) の索引、[仕様草案](plans/login.md) と [検証方針](research/login.md) を記述。英語の固定項目は公式の形式に合わせた。 |
| 実装 | 仮の指定とコメントを削除し、本体を `matches` に変更。故障時は `false`、修正後は `matches`。契約とテストを維持した。 |

**仕様だけの検査**では `2 verified, 0 errors`。この段階でも `trust account: justified` が出ましたが、同時に `the body is trusted, not verified` と表示されました。2 件は [正しい期待値の例](src/lib.rs#L29-L41) です。逆の期待値は `refuted` と判定され、通常のテスト実行から除外されます。

**草案の形式検査**では `pdd-kit tool plan check plans/login.md` が最初は終了 1 でした。Description 末尾の「。」を「.」に変更後も、ソースの相対リンク 4 件が指摘されました。同梱の草案は実装後のコミットにリンクし直して終了 0 を確認した版です。計画時の未実装コードは含めていません。

[正式な証明手順](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/codex/.plugin-root/skills/pdd-prove/SKILL.md) は開始条件の確認までです。異なるモデル系統の 2 者による計画レビューも、証明を破れるか試す 2 者の検査も実施していません。そこで [単一関数を直接調べる方法](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/codex/.plugin-root/skills/pdd-kit-manual/SKILL.md#choose-the-path) でバックエンドを実行しました。実験後の `pdd-kit tool progress show --format checklist` は `login · 19% done`、`Checking the contracts`。正式な `approved` や `proved` は記録していません。

### 実測値

計測環境は PDD Kit 0.0.12、macOS 27.0.1 arm64、Command Line Tools、Git、Node.js 26.11.1、npm 11.20.0、GitHub CLI 2.102.0。対話時に同じ作業場所で各 1 回。表は「終了コード / 経過秒」です。計画時に依存関係のビルドが済んでおり、初回のツール取得時間は別です。

| コマンド | 一致時だけ許可 | 全員拒否 | 修正後 |
| --- | --- | --- | --- |
| `pdd-kit tool verus trust --crate .` | 0 / 3.732 | 1 / 4.105 | 0 / 4.080 |
| `"$pinned/cargo-verus" verus verify --fwd-verus-args-to roots --tests` | 0 / 0.461 | 101 / 0.485 | 0 / 0.489 |
| `cargo test --locked` | 0 / 5.421 | 101 / 0.389 | 0 / 0.403 |

テスト込みの Verus 出力は `3 verified, 0 errors` → `2 verified, 1 errors` → `3 verified, 0 errors`。実装単体の `report` は修正後に `success=true verified=1 errors=0 whole-crate=true` と表示しました。テストでも今回は `bool` の両値を網羅します。入力の多い実装まで数件のテストで網羅できるとは限りません。

別の一時 HOME で完成版をコピーして追試しました。準備開始から `cargo fetch --locked` まで 29.318 秒、初回の `trust` は 24.136 秒、`report` は 15.883 秒、`cargo test` は 5.191 秒でした。2 回目の `trust` は終了 1、テストは終了 101、3 回目は両方とも終了 0。ダウンロード時間は回線に依存します。

さらに Node.js 24.21.0、npm 11.19.0 で、上記の準備から 3 回目までを新しいシェルと一時領域で再現しました。準備は 29.116 秒、検証ツールの保存先 `$HOME/.pdd-kit/tools` は約 701 MiB。3 回とも上と同じ成否でした。

<details>
<summary>仕様とコードを機械的に変えた追加検査</summary>

`pdd-kit tool verus mutate` で仕様の変更候補を試し、検査で検出できるかを `spec-quality` で集計しました。各コマンドは終了 0。未実装時に次を実行し、否定を外した 2 件をともに検出しました。

```bash
pdd-kit tool verus mutate --kind spec --work ../mutations --out ../spec.json --jobs 2 --input src/lib.rs src/lib.rs
pdd-kit tool verus spec-quality --unit login --phase plan --report ../spec.json --spec src/lib.rs --spot src/lib.rs
```

修正後にも次を実行しました。8 件中、テスト内を変えた 6 件を検出。インポートの `*` を `+` に変えた 2 件は検査不能でした。どの変更も本体の `matches` を直接変えていません。全員拒否を手で入れた工程が、実装の誤りを検出する実験です。

```bash
pdd-kit tool verus mutate --kind code --work ../mutate-code --out ../code.json --jobs 2 --input src/lib.rs src/lib.rs
pdd-kit tool verus spec-quality --unit login --phase prove --report ../code.json --spec src/lib.rs --source src/lib.rs
```

</details>

## 生成したファイルの出典

[verus_specs.rs](src/verus_specs.rs) は、PDD Kit 0.0.12 の [Verus 用テンプレート](https://github.com/githubnext/pdd-kit/blob/0.0.12/packages/core/src/backends/verus/scaffold.ts#L204-L213) から生成しました。[PDD Kit の MIT ライセンス](https://github.com/githubnext/pdd-kit/blob/0.0.12/LICENSE.md)（Copyright GitHub, Inc.）の[写し](../../licenses/pdd-kit.md)を同梱しています。
