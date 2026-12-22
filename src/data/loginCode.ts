import source from "../../docs/examples/rust/src/lib.rs?raw";

// Extract the verified function for the static lesson. Only comments and layout are omitted.
const start = source.indexOf("pub fn login(");
const lines = source.slice(start, source.indexOf("\n}", start)).split("\n");
const [declaration, result] = lines[0].split(" -> ");
if (start < 0 || !result || lines.at(-2) !== "{" || lines.at(-1)?.trim() !== "matches") {
  throw new Error("Review the login excerpt against the verified Rust function.");
}
const before = "    false";

// Verus names the return value when the agent adds the postconditions.
export const originalLogin = `${declaration}
    -> bool {
${before}
}`;
export const loginDiff = {
  signature: [declaration, `    -> ${result}`],
  contract: lines.slice(1, -2).filter((line) => !line.trim().startsWith("//")),
  before,
  after: lines.at(-1),
};
