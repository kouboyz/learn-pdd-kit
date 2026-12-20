Status: draft

# ログイン Specification

| Author(s) | Tags |
| --- | --- |
| 学習者役 | Rust, Verus, ログイン |

# Summary

- **What it does:** 登録済みの利用者のパスワードが一致するときだけログインを許可する。
- **Entrypoints:**
  - `login`: 照合結果から許可か拒否かを返す.

[計画一覧](__plan__.md) ・ [調査](../research/login.md) ・ [方法](../research/login.md#proof-strategy)

```mermaid
flowchart LR
    X[外部の照合] --> Y[判定]
    Y --> Z[許可または拒否]
```

**Caption:** 登録済みの利用者の照合が正常に終わった後の判定が対象で、照合結果は正しいと仮定する。

## Decisions

一致時は拒否も認めるか、必ず許可するか。

**Answer:** 正しければ必ず許可してください。登録済みの利用者だけを対象に、外部サービスは正常で照合結果は正しいと仮定します。照合結果を受け取って許可・拒否を返す部分だけに絞ってください。

# Entrypoints

## 1. [`login`](https://github.com/kouboyz/learn-pdd-kit/blob/e0311728524600f24ba2a5c4aa1167679d9c7e88/docs/phase3/rust/src/lib.rs#L9-L17)

- **Description:** 照合結果から許可か拒否かを返す.

### Formal Spec

<details>
<summary>Formal spec</summary>

[`lib.rs:9-14`](https://github.com/kouboyz/learn-pdd-kit/blob/e0311728524600f24ba2a5c4aa1167679d9c7e88/docs/phase3/rust/src/lib.rs#L9-L14)

```rust
pub fn login(matches: bool) -> (allowed: bool)
    ensures
        // A mismatch denies access.
        !matches ==> !allowed,
        // A match grants access.
        matches ==> allowed,
```

</details>

### Invariants

<details>
<summary>A mismatch denies access.</summary>

```mermaid
flowchart LR
    X[不一致] --> Y[拒否]
```

**Caption:** 照合が不一致のときは拒否する。

**Formal spec**

[`lib.rs:9-14`](https://github.com/kouboyz/learn-pdd-kit/blob/e0311728524600f24ba2a5c4aa1167679d9c7e88/docs/phase3/rust/src/lib.rs#L9-L14)

```rust
pub fn login(matches: bool) -> (allowed: bool)
    ensures
        // A mismatch denies access.
        !matches ==> !allowed,
        matches ==> allowed,
```

**Tests**

<details>
<summary>Scenario: 不一致で拒否</summary>

```gherkin
@test @proved @spot_mismatch
Scenario: 不一致で拒否
  Given パスワードが不一致
  When login を呼ぶ
  Then 拒否が返る
```

</details>

<details>
<summary>Scenario: 誤った期待値「不一致で許可」</summary>

```gherkin
@test @refuted @refute_allow_mismatch
Scenario: 誤った期待値「不一致で許可」
  Given パスワードが不一致
  When login を呼ぶ
  Then 許可が返る
```

</details>

</details>

<details>
<summary>A match grants access.</summary>

```mermaid
flowchart LR
    X[一致] --> Y[許可]
```

**Caption:** 照合が一致のときは許可する。

**Formal spec**

[`lib.rs:9-14`](https://github.com/kouboyz/learn-pdd-kit/blob/e0311728524600f24ba2a5c4aa1167679d9c7e88/docs/phase3/rust/src/lib.rs#L9-L14)

```rust
pub fn login(matches: bool) -> (allowed: bool)
    ensures
        !matches ==> !allowed,
        // A match grants access.
        matches ==> allowed,
```

**Tests**

<details>
<summary>Scenario: 一致で許可</summary>

```gherkin
@test @proved @spot_match
Scenario: 一致で許可
  Given パスワードが一致
  When login を呼ぶ
  Then 許可が返る
```

</details>

<details>
<summary>Scenario: 誤った期待値「一致で拒否」</summary>

```gherkin
@test @refuted @refute_deny_match
Scenario: 誤った期待値「一致で拒否」
  Given パスワードが一致
  When login を呼ぶ
  Then 拒否が返る
```

</details>

</details>

# Glossary

<details>
<summary>Glossary</summary>

Shared vocabulary for humans and agents.

## ログイン

**Test**:
契約から確かめる具体例。
_Avoid_ SPOT

**matches**:
パスワードが一致したか。

**allowed**:
ログインを許可したか。

## Relationships

- 許可と一致は同じ真偽値になる。

## Flagged ambiguities

- 一致時の動作は学習者役と合意した。

## Trusted Computing Base

</details>
