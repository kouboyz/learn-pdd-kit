Status: draft

# ログイン判定の仕様（実装後の教材用ドラフト）

| Author(s) | Tags |
|---|---|
| 学習者役 | TypeScript, boolean, login |

# Summary

- **What it does:** 登録済みの利用者のパスワードが正しければ必ず許可し、違えば必ず拒否する。
- **Entrypoints:**
  - `canLogin` → `canLogin`: 照合結果に応じてログインの可否を返す.

[Plan](__plan__.md) · [Research](../research/canLogin.md) · [Proof strategy](../research/canLogin.md#proof-strategy)

```mermaid
flowchart LR
  照合 --> canLogin --> 判定
```

**Caption:** 判定だけが対象。外部サービスは正常で、照合結果は正しいと仮定する。

## Decisions

- **正しいときに拒否してもよいか？** 拒否可なら全員拒否でも条件を満たす。**Answer:** 学習者役は、正しければ必ず許可することを選んだ。

# Entrypoints

## 1. `canLogin` → [`canLogin`](https://github.com/kouboyz/learn-pdd-kit/blob/9c5e52e397299479c696754e3695acd6c1b21996/docs/phase3/typescript/sample/login.ts#L1-L5)

- **Description:** 照合結果に応じてログインの可否を返す.

### Formal Spec

<details>
<summary>Formal spec</summary>

[`canLogin`](https://github.com/kouboyz/learn-pdd-kit/blob/9c5e52e397299479c696754e3695acd6c1b21996/docs/phase3/typescript/sample/login.ts#L1-L5)

```ts
// Access is granted if and only if the password matches.
//@ ensures \result === passwordMatches
export function canLogin(passwordMatches: boolean): boolean
```

</details>

### Invariants

<details>
<summary>Access is granted if and only if the password matches.</summary>

```mermaid
flowchart LR
  不一致 --> 拒否
  一致 --> 許可
```

**Caption:** どちらの入力でも可否が決まる。

**Formal spec**

[`canLogin`](https://github.com/kouboyz/learn-pdd-kit/blob/9c5e52e397299479c696754e3695acd6c1b21996/docs/phase3/typescript/sample/login.ts#L1-L5)

```ts
// Access is granted if and only if the password matches.
//@ ensures \result === passwordMatches
export function canLogin(passwordMatches: boolean): boolean
```

**Tests**

<details>
<summary>Scenario: 不一致なら拒否</summary>

```gherkin
@test @proved @rejectMismatch
Scenario: 不一致なら拒否
  Given 照合結果は false
  When canLogin に渡す
  Then 戻り値は false
```
</details>

<details>
<summary>Scenario: 一致なら許可</summary>

```gherkin
@test @proved @allowMatch
Scenario: 一致なら許可
  Given 照合結果は true
  When canLogin に渡す
  Then 戻り値は true
```
</details>

<details>
<summary>Scenario: 不一致でも許可は誤り</summary>

```gherkin
@test @refuted @allowMismatch
Scenario: 不一致でも許可は誤り
  Given 照合結果は false
  When canLogin に渡す
  Then 戻り値は true
```
</details>

<details>
<summary>Scenario: 一致でも拒否は誤り</summary>

```gherkin
@test @refuted @rejectMatch
Scenario: 一致でも拒否は誤り
  Given 照合結果は true
  When canLogin に渡す
  Then 戻り値は false
```
</details>

</details>

# Glossary

<details>
<summary>Glossary</summary>

Shared vocabulary for humans and agents.

## ログイン

**canLogin**:
ログイン判定。

**passwordMatches**:
照合結果を表す **boolean**。

**boolean**:
真偽値。

**result**:
判定が返す真偽値。

**Test**:
仕様に照らす具体例。

## Relationships

- **canLogin** に **passwordMatches** を渡す。

## Flagged ambiguities

- 正しいときは必ず許可する。

## Trusted Computing Base

**照合と変換** *(assumed)*:
外部照合と LemmaScript の変換を信頼する。 → [`canLogin`](https://github.com/kouboyz/learn-pdd-kit/blob/9c5e52e397299479c696754e3695acd6c1b21996/docs/phase3/typescript/sample/login.ts#L1-L5)

</details>
