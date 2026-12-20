#[cfg(verus_only)]
mod verus_specs;

use vstd::prelude::*;

verus! {

/// Decides access from a password match for a registered customer.
pub fn login(matches: bool) -> (allowed: bool)
    ensures
        // A mismatch denies access.
        !matches ==> !allowed,
        // A match grants access.
        matches ==> allowed,
{
    matches
}

} // verus!

#[cfg(test)]
mod spots {
    use super::login;
    use vstd::pervasive::runtime_assert;
    use vstd::prelude::*;

    verus! {

    /// pdd_spot: A mismatch must be denied.
    #[test]
    fn spot_mismatch() {
        let allowed = login(false);
        runtime_assert(!allowed);
    }

    /// pdd_spot: A match must be allowed.
    #[test]
    fn spot_match() {
        let allowed = login(true);
        runtime_assert(allowed);
    }

    /// pdd_refute: A mismatch cannot be allowed.
    #[cfg(pdd_refute = "allow_mismatch")]
    #[test]
    fn refute_allow_mismatch() {
        let allowed = login(false);
        runtime_assert(allowed);
    }

    /// pdd_refute: A match cannot be denied.
    #[cfg(pdd_refute = "deny_match")]
    #[test]
    fn refute_deny_match() {
        let allowed = login(true);
        runtime_assert(!allowed);
    }

    } // verus!
}
