# Codex への登録を確認する

一時的な Codex 環境に [PDD Kit 0.0.13](https://github.com/githubnext/pdd-kit/blob/0.0.13/apps/codex/README.md) を導入し、プラグイン、スキル、MCP サーバーの登録を確かめます。証明を試す場合は [Rust と Verus](rust/README.md) または [TypeScript と LemmaScript](typescript/README.md) に進んでください。

## 既存の設定を変えずに試す

macOS のターミナルで、Node.js 24.20 以上、npm、Codex CLI が使えることを確認します。各コマンドのディレクトリは `PATH` に絶対パスで指定します。ダウンロードにはネット接続が必要です。[公式インストーラー](https://github.com/githubnext/pdd-kit/releases/tag/0.0.13) の対象を Codex に限定します。下のコマンドは一時ディレクトリ内で新しい HOME と CODEX_HOME を使い、普段の Codex の認証情報や設定はコピーしません。

~~~bash
(
  set -eu
  lab=$(mktemp -d /private/tmp/learn-pdd-codex.XXXXXXXX)
  echo "$lab"
  cd "$lab"
  mkdir -p home/.codex tmp
  curl -fsSL https://raw.githubusercontent.com/githubnext/pdd-kit/0.0.13/scripts/install.sh -o install.sh
  env -i HOME="$PWD/home" CODEX_HOME="$PWD/home/.codex" \
    XDG_CONFIG_HOME="$PWD/home/.config" XDG_CACHE_HOME="$PWD/home/.cache" \
    XDG_DATA_HOME="$PWD/home/.local/share" XDG_STATE_HOME="$PWD/home/.local/state" \
    PDD_KIT_NO_UPDATE_CHECK=1 PATH="$PWD/home/.local/bin:$PATH" \
    TMPDIR="$PWD/tmp" /bin/bash --noprofile --norc <<'CHECK'
set -eu
node --version
npm --version
codex --version
codex plugin marketplace list
codex mcp list
bash install.sh --version 0.0.13 --agents codex --dry-run
/usr/bin/time -p bash install.sh --version 0.0.13 --agents codex --verbose
pdd-kit --version
codex plugin marketplace list
codex plugin list
codex mcp list
for skill in pdd-kit-manual pdd-plan pdd-prove verus lemmascript-typescript; do
  cmp "$CODEX_HOME/plugins/cache/pdd-kit/pdd-kit/0.0.13/skills/$skill/SKILL.md" \
      "$HOME/.pdd-kit/app/apps/skills/core/$skill/SKILL.md"
  echo "$skill identical"
done
CHECK
)
~~~

`pdd-kit --version` と `codex plugin list` の出力にどちらも `0.0.13` と表示されることを確認してください。`codex mcp list` では `pdd-kit` と `pldb` がともに `enabled` になっていれば登録できています。

終了すると元の環境に戻ります。一時ディレクトリの場所は冒頭に表示されます。不要になったらそのディレクトリだけを削除できます。

## 実測結果

2026年12月20日に PDD Kit 0.0.12 で確認した記録です。環境は macOS 27.0.1 arm64、`codex-cli 0.162.1`。導入前はマーケットプレイスも MCP サーバーも未登録でした。インストーラーの実時間は Node.js 26.11.1、npm 11.20.0 で13.12秒、別の一時環境の Node.js 24.21.0、npm 11.19.0 で10.62秒でした（各1回、終了0）。

| 確認方法 | 結果の抜粋（一時パスを短縮） |
| --- | --- |
| `pdd-kit --version` | `pdd-kit 0.0.12` |
| `codex plugin marketplace list` | `pdd-kit` が `$HOME/.pdd-kit/app` を参照 |
| `codex plugin list` | `pdd-kit@pdd-kit  installed, enabled  0.0.12` |
| `codex mcp list` | ローカルの `$HOME/.local/bin/pdd-kit mcp` と外部の論文検索用 `pldb` がともに `enabled` |
| `cmp` | 上記5スキルの `SKILL.md` はプラグイン側と配布パッケージ側で一致（全件終了0） |

## 対話で試すとき

[公式の進め方](https://github.com/githubnext/pdd-kit/blob/0.0.13/README.md#run-your-first-verification-task) では、導入した環境で Codex を再起動し、対象のプロジェクトを開いて依頼します。以下は **未実測の起動例** です。先ほど表示された一時パスを `lab` に指定します。通常のターミナルから、言語ごとにこのブロックを1回ずつ実行します。プラグインの設定は共通で、コードを書く場所は毎回新しい空のフォルダーです。

~~~bash
(
  set -eu
  lab=/private/tmp/learn-pdd-codex.XXXXXXXX
  test -x "$lab/home/.local/bin/pdd-kit"
  cd "$(mktemp -d "$lab/login.XXXXXXXX")"
  echo "$PWD"
  env -i HOME="$lab/home" CODEX_HOME="$lab/home/.codex" \
    PATH="$lab/home/.local/bin:$PATH" TERM="${TERM:-xterm-256color}" \
    TMPDIR="$lab/tmp" PDD_KIT_NO_UPDATE_CHECK=1 codex
)
~~~

Codex へのサインインと検証器の導入は別途必要です。各言語の対話記録の最初の依頼文を渡し、仕様を確認してから証明を依頼します。空のプロジェクトでは言語も指定します。モデルの応答や進行は変わり得ます。完成したサンプルだけを再検証する場合は、この起動例を飛ばして各言語の README で別の作業場所を用意します。

**初回の取得が GitHub 認証で止まった場合の対処案（未実測）**　上の `env -i` は普段の `gh` の設定を引き継ぎません。通常の別ターミナルで `gh auth status` を確認し、先ほどの `lab` と、起動時に表示されたプロジェクトのパスを指定します。下の `backend` は [Rust](rust/README.md) なら `verus`、[TypeScript](typescript/README.md) なら `lemmascript` です。既存の設定場所は導入コマンドだけに渡し、Codex の起動環境に追加しません。

~~~bash
(
  set -eu
  lab=/private/tmp/learn-pdd-codex.XXXXXXXX
  cd "$lab/login.XXXXXXXX"
  backend=verus
  ghdir=${GH_CONFIG_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/gh}
  env -i HOME="$lab/home" TMPDIR="$lab/tmp" PATH="$lab/home/.local/bin:$PATH" \
    GH_CONFIG_DIR="$ghdir" "$lab/home/.local/bin/pdd-kit" tool "$backend" install
)
~~~

導入が終わったら、元の Codex で同じ検査の再実行を依頼します。

この最後の対話手順は案内です。検証で実際に行ったのはプラグインの導入と登録確認までです。ログイン判定の対話は別の実験で、Codex サブエージェントが公式のスキル文書を明示的に読み、PDD Kit の CLI を実行しました。ここでインストールしたプラグインの自動起動、認証した新規 CLI セッションでの対話、外部 MCP への接続は確認していません。
