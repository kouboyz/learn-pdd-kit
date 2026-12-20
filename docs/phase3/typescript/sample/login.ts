// Access is granted if and only if the password matches.
//@ ensures \result === passwordMatches
export function canLogin(passwordMatches: boolean): boolean {
  return passwordMatches;
}
