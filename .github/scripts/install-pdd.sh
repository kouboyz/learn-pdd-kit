#!/usr/bin/env bash
set -euo pipefail

# Public release assets for GitHub-hosted Ubuntu x64 runners.
version=0.0.13
work=$(mktemp -d "$RUNNER_TEMP/pdd.XXXXXXXX")
app="$work/pdd-kit"
core="$app/packages/core"
export PDD_KIT_TOOLS_HOME="$work/tools"

download() {
  local asset=$1 digest=$2 file="$work/$3"
  curl -fsSL --retry 3 "https://github.com/githubnext/pdd-kit/releases/download/$asset" -o "$file"
  printf '%s  %s\n' "$digest" "$file" | sha256sum --check -
}

# Match scripts/install.sh in the pinned release, without configuring an agent.
download "$version/pdd-kit-$version-linux-x64.tar.gz" \
  66d2b83663e2506f027e6169c900155d3ea5c68030d35fd7d9b4de3956871aef cli.tar.gz
tar -xzf "$work/cli.tar.gz" -C "$work"
npm --prefix "$app" ci --omit=dev --ignore-scripts --no-audit --no-fund
npm --prefix "$app" run ensure --workspace @githubnext/pdd-kit-natives
export PATH="$core/bin:$PATH"
pdd-kit --version | grep -Fx "pdd-kit $version"

# Preinstall the archives from packages/core/src/backends/verifier-pins.ts.
# PDD Kit's own unpacker supports their Zstandard compression. A cache miss
# in 'tool tla install' would otherwise require a signed-in GitHub CLI.
release=tools-2026.12.14.1
download "$release/tla2tools-1.7.4.zip" \
  1590d68abb0859852b0b534274733d30b7833cc966c948005df2b7f1299b38b1 tlc.zip
download "$release/temurin-jre-21.0.13.1%2B2-linux-x64.zip" \
  89ea41468aff985f4bcbf9763c71b8bedf8526c5b2739738b56c121459e413f5 jre.zip
node "$core/scripts/image-unpack.mjs" unzip "$work/tlc.zip" "$PDD_KIT_TOOLS_HOME/tla2tools/1.7.4"
node "$core/scripts/image-unpack.mjs" unzip "$work/jre.zip" "$PDD_KIT_TOOLS_HOME/temurin-jre/21.0.13.1+2"
pdd-kit tool tla install
pdd-kit tool tla ready

echo "$core/bin" >> "$GITHUB_PATH"
echo "PDD_KIT_TOOLS_HOME=$PDD_KIT_TOOLS_HOME" >> "$GITHUB_ENV"
