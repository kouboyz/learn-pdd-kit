import «login.def»

set_option velvet.semantics.termination "total"

prove_correct canLogin by
  velvet_vcgen [canLogin] with (exact rfl)
