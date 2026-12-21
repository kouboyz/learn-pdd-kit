# Rust のログイン判定を全員拒否に変えるとどうなるか

**「一致なら許可」を残して全員を拒否すると、Verus はその条件に違反すると報告しました。** [教材の `login` 関数](src/lib.rs#L9-L17)の16行目だけを `matches` → `false` → `matches` と変えた実行記録です。最後に元のファイルとの一致も確認しました。

## 3回の実行結果

2026年12月22日（日本時間）に macOS 27.0.1（arm64）、Node.js 24.21.0、PDD Kit 0.0.13、Verus 0.2026.11.29.f823b28、Rust 1.100.0、Z3 4.16.0 で実行しました。[手元で再現する手順](README.md#手元で-3-回実行する)と同様に、作業場所は教材をコピーした一時フォルダーの `login/` です。表の数値は終了コードです。

| コマンド | 一致時だけ許可 | 全員拒否 | 修正後 |
| --- | ---: | ---: | ---: |
| `pdd-kit tool verus trust --crate .` | 0 | 1 | 0 |
| `pdd-kit tool verus report` | 0 | 未実行 | 0 |
| `cargo test --locked` | 0 | 101 | 0 |
| `"$pinned/cargo-verus" verus verify --fwd-verus-args-to roots --tests` | 0 | 101 | 0 |

最後の行は各回とも `cargo clean -p login-decision` の直後に実行しました。`$pinned` は手順の準備で確認する Verus の場所です。

## 模擬 PR #12 で読む記録

同日に別のコピーで、修正前と修正後を再実行しました。PR の最初の緑のチェックは、不一致の例だけを実行した結果に対応します。全員を拒否する本体でも `cargo test --locked spot_mismatch` は終了0でした。

```text
test spots::spot_mismatch ... ok
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 1 filtered out
```

画面に出る `pdd-kit tool verus trust` も、`login/` で実行して確認しました。`--crate .` を付けたときと同じく、全員拒否では終了1で14行目の違反、修正後は終了0でした。画面では Rust の宣言を折り返し、コメントとマクロを省略しています。最初の PR では通常の Rust の戻り値 `bool` を示し、計画の反映時に Verus で戻り値を `allowed` と名付けて2条件を書きます。

## 全員拒否で失敗した条件

Verus が指したのは「照合結果が一致なら許可する」という約束です。

```text
error: postcondition not satisfied
  --> src/lib.rs:14:9
   |
14 |         matches ==> allowed,
   |         ^^^^^^^^^^^^^^^^^^^ failed this postcondition
15 | {
16 |     false
   |     ----- at the end of the function body

verification results:: 2 verified, 1 errors
```

`cargo test` で[一致と不一致の2例](src/lib.rs#L29-L41)を実際に動かすと、`login(true)` を呼ぶ一致の例だけが失敗しました。

```text
test spots::spot_mismatch ... ok
test spots::spot_match ... FAILED
```

## 修正後に確認できたこと

`report` の出力は1回目、3回目とも次のとおりです。Verus は関数本体が両方の条件を満たすと確認しました。

```text
result 1: success=true verified=1 errors=0 whole-crate=true vir-error=false
  verified login_decision::login
```

`--tests` 付きの Verus では本体と2例を合わせて `verification results:: 3 verified, 0 errors`。実行時テストは `2 passed; 0 failed` でした。

対象は照合結果の真偽を受け取って許可・拒否を返す関数です。外部の照合処理が正しいことは仮定です。演習に登場する `tests/matching.rs` の外部照合テストはシミュレーションで、ここで実行した2件とは別です。模擬 PR の実装全体や TLA+ モデルとの対応は検証していません。[計画](plans/login.md)は草案のままで、今回は Verus を直接実行しました。PDD Kit の正式な証明手順（`pdd-prove`）は完了していません。
