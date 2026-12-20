import «login.test.def»

set_option velvet.semantics.termination "total"

prove_correct rejectMismatch by
  velvet_vcgen [rejectMismatch] with (exact canLogin_spec false)

prove_correct allowMatch by
  velvet_vcgen [allowMatch] with (exact canLogin_spec true)
