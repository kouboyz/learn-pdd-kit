# 全員を拒否するのに、なぜ合格する？

📖 **公式例をアレンジ** · [PDD Kit公式のログイン例](https://githubnext.com/projects/pdd-kit/#introducing-pdd-kit)

[ブラウザ演習の記録](../../../src/data/checks.ts) と同じ条件を [Login.tla](Login.tla) に書き起こしました。ここでは手元の PDD Kit から TLC を呼び、ログイン判定の有限モデルを検査します。初回の合否を予想してから実行してください。

## 何を変えるか

登録済みの利用者に限り、外部サービスは正常で照合結果 `matches` は正しいと仮定します。`allowed` は許可なら真です。モデルの `Init` が一致と不一致の2通りに対して判定結果まで決め、`Next` はそのままの状態を保ちます。ログイン1回を扱うためです。

| 順番 | 設定 | 判定 | 検査する条件 |
| --- | --- | --- | --- |
| 1 | [01-weak.cfg](01-weak.cfg) | 全員を拒否 | 違えば拒否（`RejectMismatch`） |
| 2 | [02-strong.cfg](02-strong.cfg) | 全員を拒否 | 上に「正しければ許可」（`AllowMatch`）を追加 |
| 3 | [03-fixed.cfg](03-fixed.cfg) | 一致したときだけ許可 | 2回目と同じ |

1→2 では設定に `INVARIANT AllowMatch` を1行追加します。2→3 では判定を選ぶ定数 `DenyAll` だけを `TRUE` から `FALSE` に変えます。3通りの設定は用意済みです。

## 手元で実行する

macOS または Linux で Node.js 24.20 以上、npm、GitHub CLI（`gh`、github.com にログイン済み）、ネット接続を用意します。下のブロックをリポジトリのルートで実行します。括弧内だけ環境を切り替え、作業用のコピーに対して実行します。端末から再現するだけならエージェント連携は不要です。

~~~bash
(
  set -eu
  gh_dir="${GH_CONFIG_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/gh}"
  lab=$(mktemp -d "${TMPDIR:-/tmp}/learn-pdd-model.XXXXXXXX")
  echo "$lab"
  mkdir -p "$lab/home" "$lab/model"
  cp docs/examples/login/Login.tla docs/examples/login/*.cfg "$lab/model/"
  cd "$lab"
  export HOME="$lab/home"
  export XDG_CONFIG_HOME="$HOME/.config" XDG_CACHE_HOME="$HOME/.cache"
  export XDG_DATA_HOME="$HOME/.local/share" XDG_STATE_HOME="$HOME/.local/state"
  export PATH="$HOME/.local/bin:$PATH" PDD_KIT_TOOLS_HOME="$HOME/.pdd-kit/tools"
  export PDD_KIT_NO_UPDATE_CHECK=1
  curl -fsSL https://raw.githubusercontent.com/githubnext/pdd-kit/0.0.13/scripts/install.sh -o install.sh
  bash install.sh --version 0.0.13 --minimal
  pdd-kit --version
  cd model
  GH_CONFIG_DIR="$gh_dir" pdd-kit tool tla install
  pdd-kit tool tla ready
  shasum -a 256 Login.tla *.cfg > ../files.sha256
  for cfg in 01-weak.cfg 02-strong.cfg 03-fixed.cfg; do
    echo "$cfg"
    code=0
    pdd-kit tool tla tlc --config "$cfg" Login.tla || code=$?
    echo "pdd-kit exit=$code"
  done
  shasum -a 256 -c ../files.sha256
)
~~~

ログは各回の先頭の判定語から読みます。2回目の反例で止めず3回目まで進むため、個別の終了コードを表示します。最後の `OK` はファイルの一致を示します。検査結果は各回の出力で確認してください。一時フォルダーの場所は冒頭に表示されます。不要になったらそのフォルダーだけを削除できます。

Codex に依頼するときは、一時フォルダーの `model` を開き、同じ CLI とツールの場所を伝えます。実際に検証担当の Codex が受けた依頼です。

> PDD Kit を使って、ログイン判定のモデルを3つの設定で順番に検査してください。モデルと設定は変更せず、2回目の反例を示してください。1回目はなぜ合格し、3回目には何が変わったのかを説明してください。

## 実行記録と読み方

2026年12月21日（日本時間）、[GitHub Actions](https://github.com/kouboyz/learn-pdd-kit/actions/runs/50690732650) で PDD Kit 0.0.13 を使い、3つの設定を順に検査しました。環境は Ubuntu 24.04、Node.js 24.21.0、[TLA+ ツールと Java](../../../.github/scripts/install-pdd.sh) です。

| 設定 | PDD Kit の判定 | 終了コード |
| --- | --- | ---: |
| 01 | `PASS` | 0 |
| 02 | `COUNTEREXAMPLE` | 1 |
| 03 | `PASS` | 0 |

[自動テスト](../../../tests/login-model.mjs)では、教材の記録と判定が一致するかを確認します。02 では TLC の終了コードが 12 で、違反した条件が `AllowMatch` であることと、反例の入出力も確認します。以下は CI の成果物 `pdd-Review-1` に含まれる `login.log` からの抜粋です。

~~~text
PASS: TLC explored all 2 distinct reachable states (4 generated, depth 1) and found no violation. This holds for the configuration's constants and constraints only.

COUNTEREXAMPLE: invariant AllowMatch is violated by an initial state, by this trace:
  1. Initial predicate: allowed = FALSE, matches = TRUE

PASS: TLC explored all 2 distinct reachable states (4 generated, depth 1) and found no violation. This holds for the configuration's constants and constraints only.
~~~

1回目の「違えば拒否」は、一致時の動作を決めていません。2回目に「正しければ許可」を加えて初めて、正しいパスワードを拒否する一件が反例になりました。3回目は両条件を保ったまま判定だけを直すと、到達する2状態とも条件を満たしました。照合処理、連続した試行、Rust や TypeScript の実装はこの検査の対象外です。

## 反例と環境エラーを区別する

- 検査ツールの取得時に `gh isn't signed in` と表示されたら、GitHub CLI のサインイン状態を確認します。上の手順では `GH_CONFIG_DIR` に既存の設定場所を指定しています。
- `ERROR` や探索未完了の `UNCHECKED` でも PDD Kit の終了コードは 1 になり得ます。反例が見つかったかどうかは、出力の先頭にある判定語と反例の内容で判断します。

[導入手順](https://github.com/githubnext/pdd-kit/blob/0.0.13/docs/getting-started/installation.md) · [TLC の判定の意味](https://github.com/githubnext/pdd-kit/blob/0.0.13/docs/agent-guides/backends.md)
