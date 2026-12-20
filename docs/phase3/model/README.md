# A　全員を拒否するのに、なぜ合格する？

[Phase 2 の記録](../../../src/data/checks.ts) と同じ条件を [Login.tla](Login.tla) に書き起こしました。ここでは手元の PDD Kit から TLC を呼び、ログイン判定の有限モデルを検査します。初回の合否を予想してから実行してください。

## 何を変えるか

登録済みの利用者に限り、外部サービスは正常で照合結果 `matches` は正しいと仮定します。`allowed` は許可なら真です。モデルの `Init` が一致と不一致の2通りに対して判定結果まで決め、`Next` はそのままの状態を保ちます。ログイン1回を扱うためです。

| 順番 | 設定 | 判定 | 検査する条件 |
| --- | --- | --- | --- |
| 1 | [01-weak.cfg](01-weak.cfg) | 全員を拒否 | 違えば拒否（`RejectMismatch`） |
| 2 | [02-strong.cfg](02-strong.cfg) | 全員を拒否 | 上に「正しければ許可」（`AllowMatch`）を追加 |
| 3 | [03-fixed.cfg](03-fixed.cfg) | 一致したときだけ許可 | 2回目と同じ |

1→2 では設定に `INVARIANT AllowMatch` を1行追加します。2→3 では判定を選ぶ定数 `DenyAll` だけを `TRUE` から `FALSE` に変えます。3通りの設定は用意済みです。

## 手元で実行する

macOS で Node.js 24.20 以上、npm、GitHub CLI（`gh`、github.com にログイン済み）、ネット接続を用意します。下のブロックをリポジトリのルートで実行します。括弧内だけ環境を切り替え、作業用のコピーに対して実行します。端末から再現するだけならエージェント連携は不要です。

~~~bash
(
  set -eu
  gh_dir="${GH_CONFIG_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/gh}"
  lab=$(mktemp -d /private/tmp/learn-pdd-model.XXXXXXXX)
  echo "$lab"
  mkdir -p "$lab/home" "$lab/model"
  cp docs/phase3/model/Login.tla docs/phase3/model/*.cfg "$lab/model/"
  cd "$lab"
  export HOME="$lab/home"
  export XDG_CONFIG_HOME="$HOME/.config" XDG_CACHE_HOME="$HOME/.cache"
  export XDG_DATA_HOME="$HOME/.local/share" XDG_STATE_HOME="$HOME/.local/state"
  export PATH="$HOME/.local/bin:$PATH" PDD_KIT_TOOLS_HOME="$HOME/.pdd-kit/tools"
  export PDD_KIT_NO_UPDATE_CHECK=1
  curl -fsSL https://raw.githubusercontent.com/githubnext/pdd-kit/0.0.12/scripts/install.sh -o install.sh
  bash install.sh --version 0.0.12 --minimal
  pdd-kit --version
  cd model
  GH_CONFIG_DIR="$gh_dir" pdd-kit tool tla install
  pdd-kit tool tla ready
  shasum -a 256 Login.tla *.cfg > ../files.sha256
  for cfg in 01-weak.cfg 02-strong.cfg 03-fixed.cfg; do
    echo "$cfg"
    code=0
    /usr/bin/time -p pdd-kit tool tla tlc --config "$cfg" Login.tla || code=$?
    echo "pdd-kit exit=$code"
  done
  shasum -a 256 -c ../files.sha256
)
~~~

ログは各回の先頭の判定語から読みます。2回目の反例で止めず3回目まで進むため、個別の終了コードを表示します。最後の `OK` はファイルの一致を示します。検査結果は各回の出力で確認してください。一時フォルダーの場所は冒頭に表示されます。不要になったらそのフォルダーだけを削除できます。

Codex に依頼するときは、一時フォルダーの `model` を開き、同じ CLI とツールの場所を伝えます。実際に検証担当の Codex が受けた依頼です。

> PDD Kit を使って、ログイン判定のモデルを3つの設定で順番に検査してください。モデルと設定は変更せず、2回目の反例を示してください。1回目はなぜ合格し、3回目には何が変わったのかを説明してください。

## 実行記録と読み方

2026年12月20日、macOS 27.0.1 arm64、Node.js 26.11.1、npm 11.20.0、gh 2.102.0、PDD Kit 0.0.12 を使用。TLA+ ツールは `tla2tools.jar` 1.7.4（TLC2 2.19、rev 5a47802）、Java は Temurin 21.0.13.1+2 です。CLI 導入後の `tla install` は12.94秒、`tla ready` は1.41秒でいずれも終了0。後者は同梱の動作確認用モデルを検査します。

| 回 | PDD Kit の判定 | PDD Kit の終了コード | TLC 自体の終了コード | 実時間 |
| --- | --- | --- | --- | --- |
| 1 | `PASS` | 0 | 0 | 0.91秒 |
| 2 | `COUNTEREXAMPLE` | 1 | 12 | 0.90秒 |
| 3 | `PASS` | 0 | 0 | 0.92秒 |

各回の先頭出力を順に抜粋しました。表の実時間はツール導入後に `/usr/bin/time -p` で測った各1回の `real` です。別の空の一時フォルダーでも Node.js 24.21.0、npm 11.19.0 で上の手順を導入から通し、同じ判定と反例を確認しました（順に0.97秒、1.00秒、1.00秒）。どちらの実行でも4ファイルの SHA-256 は検査前後で一致しました。

~~~text
PASS: TLC explored all 2 distinct reachable states (4 generated, depth 1) and found no violation. This holds for the configuration's constants and constraints only.

COUNTEREXAMPLE: invariant AllowMatch is violated by an initial state, by this trace:
  1. Initial predicate: allowed = FALSE, matches = TRUE

PASS: TLC explored all 2 distinct reachable states (4 generated, depth 1) and found no violation. This holds for the configuration's constants and constraints only.
~~~

1回目の「違えば拒否」は、一致時の動作を決めていません。2回目に「正しければ許可」を加えて初めて、正しいパスワードを拒否する一件が反例になりました。3回目は両条件を保ったまま判定だけを直すと、到達する2状態とも条件を満たしました。照合処理、連続した試行、Rust や TypeScript の実装はこの検査の対象外です。

## 反例と環境エラーを区別する

- 一時 HOME だけでは公式ツールの取得時に `gh isn't signed in` が出ました。上の手順では取得時に既存の GitHub CLI の設定場所を指定します。認証情報を一時フォルダーにコピーする必要はありません。
- Java の待受が禁止された環境では、3回とも `ERROR`、`java.net.SocketException: Operation not permitted`、PDD Kit 終了1（TLC は255）でした。同じ一時フォルダーで Java のローカル待受を許可した実行が上の記録です。`ERROR` や探索未完了の `UNCHECKED` も終了1になり得るので、必ず判定語と反例の中身を確かめます。

導入は [0.0.12 のリリース手順](https://github.com/githubnext/pdd-kit/releases/tag/0.0.12)、判定の意味は [同版のバックエンド資料](https://github.com/githubnext/pdd-kit/blob/0.0.12/docs/agent-guides/backends.md) と `pdd-kit tool tla tlc --help` に照らして確認しました。
