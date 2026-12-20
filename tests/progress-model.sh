#!/usr/bin/env bash
set -euo pipefail
unit=src/lib/Progress.model
lab=$(mktemp -d "${TMPDIR:-/tmp}/progress-model.XXXXXXXX")
echo "Reports: $lab"

for name in MCProgress ProgressSpots; do
  pdd-kit tool tla tlc "$unit/$name.tla" | tee "$lab/$name.log"
  grep -q '^PASS: TLC explored all ' "$lab/$name.log"
  grep -q '0 states left on queue' "$lab/$name.log"
done
node "$unit/negative.mjs" | tee "$lab/negative.log"

pdd-kit tool tla differential "$unit/crosscheck" --seed phase4b --cases 100 --out "$lab/diff.json"
node --input-type=module - "$lab/diff.json" <<'JS'
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
assert.deepEqual(report.errors, []);
assert.equal(report.mode, "replay");
assert.equal(report.cases, 100);
assert.equal(report.edge_cases, 62 * 16 * 2);
assert.equal(report.disagreements, 0);
JS
