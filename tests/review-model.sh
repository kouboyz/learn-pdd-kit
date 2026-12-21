#!/usr/bin/env bash
set -euo pipefail
unit=src/lib/Review.model
work=$(mktemp -d "${TMPDIR:-/tmp}/review-model.XXXXXXXX")
lab=${PDD_REPORT_DIR:-$work}
mkdir -p "$lab"
echo "Reports: $lab"

node tests/login-model.mjs 2>&1 | tee "$lab/login.log"

for name in MCReview ReviewSpots; do
  pdd-kit tool tla tlc "$unit/$name.tla" 2>&1 | tee "$lab/$name.log"
  grep -q '^PASS: TLC explored all ' "$lab/$name.log"
  grep -q ', 0 states left on queue' "$lab/$name.log"
done
node "$unit/negative.mjs" 2>&1 | tee "$lab/negative.log"

pdd-kit tool tla differential "$unit/crosscheck" --seed phase4a --cases 100 --out "$lab/diff.json"
# differential can exit zero with disagreements. Require a complete, clean replay.
node --input-type=module - "$lab/diff.json" <<'JS'
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
assert.deepEqual(report.errors, []);
assert.equal(report.mode, "replay");
assert.equal(report.cases, 100);
assert.equal(report.edge_cases, 184 * 21);
assert.equal(report.disagreements, 0);
JS

if [[ ${1:-} != --quality ]]; then exit 0; fi

pdd-kit tool tla mutate --kind spec --max 200 --jobs 3 --work "$work/spec-work" --out "$lab/spec.json" \
  --input "$unit/Review.tla" --input "$unit/ReviewClients.tla" \
  --input "$unit/ReviewSpots.tla" --input "$unit/ReviewSpots.cfg" \
  --input "$unit/MCReview.tla" --input "$unit/MCReview.cfg" "$unit/ReviewSpec.tla"

pdd-kit tool tla mutate --kind model --max 200 --jobs 3 --work "$work/model-work" --out "$lab/model.json" \
  --check 'node src/lib/Review.model/crosscheck/replay.mjs' \
  --input src/lib/review.ts --input "$unit/crosscheck/manifest.json" \
  --input "$unit/crosscheck/coverage.mjs" \
  --input "$unit/crosscheck/Replay.tla" --input "$unit/crosscheck/replay.mjs" "$unit/Review.tla"

pdd-kit tool tla spec-quality --unit Review --phase plan --relation model \
  --source src/lib/review.ts --spec "$unit/ReviewSpec.tla" --spot "$unit/ReviewSpots.tla" \
  --report "$lab/spec.json" --report "$lab/model.json" --report "$lab/diff.json" --out "$lab/gate.json"
