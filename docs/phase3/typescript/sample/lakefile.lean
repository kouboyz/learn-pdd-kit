import Lake
open Lake DSL

require LemmaScript from ".pdd-kit/vendor/LemmaScript"

package login where
  packagesDir := ".pdd-kit/vendor/LemmaScript/.lake/packages"
  leanOptions := #[⟨`autoImplicit, false⟩, ⟨`relaxedAutoImplicit, false⟩]

@[default_target]
lean_lib Login where
  roots := #[`«login.types», `«login.def», `«login.proof»,
    `«login.test.types», `«login.test.def», `«login.test.proof»]
