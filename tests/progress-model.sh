#!/usr/bin/env bash
set -euo pipefail
unit=src/lib/Progress.model
work=$(mktemp -d "${TMPDIR:-/tmp}/progress-model.XXXXXXXX")
lab=${PDD_REPORT_DIR:-$work}
mkdir -p "$lab"
echo "Reports: $lab"

for name in MCProgress ProgressSpots; do
  pdd-kit tool tla tlc "$unit/$name.tla" 2>&1 | tee "$lab/$name.log"
  grep -q '^PASS: TLC explored all ' "$lab/$name.log"
  grep -q ', 0 states left on queue' "$lab/$name.log"
done
node "$unit/negative.mjs" 2>&1 | tee "$lab/negative.log"

pdd-kit tool tla differential "$unit/crosscheck" --seed phase4b --cases 100 --out "$lab/diff.json"
node --input-type=module - "$lab/diff.json" <<'JS'
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
assert.deepEqual(report.errors, []);
assert.equal(report.mode, "replay");
assert.equal(report.cases, 100);
assert.equal(report.edge_cases, 160 * 21 * 2 + 159 + 1);
assert.equal(report.disagreements, 0);
JS

if [[ ${1:-} != --quality ]]; then exit 0; fi

pdd-kit tool tla mutate --kind spec --max 200 --jobs 4 --work "$work/spec-work" --out "$lab/spec.json" \
  --input src/lib/Review.model/Review.tla --input src/lib/Review.model/ReviewSpec.tla --input "$unit/Progress.tla" \
  --input "$unit/ProgressSpots.tla" --input "$unit/ProgressSpots.cfg" \
  --input "$unit/MCProgress.tla" --input "$unit/MCProgress.cfg" "$unit/ProgressSpec.tla"

pdd-kit tool tla mutate --kind model --max 200 --jobs 4 --work "$work/model-work" --out "$lab/model.json" \
  --check 'node src/lib/Progress.model/crosscheck/replay.mjs' \
  --input src/lib/review.ts --input src/lib/progress.ts --input src/lib/Review.model/Review.tla \
  --input "$unit/crosscheck/manifest.json" --input "$unit/crosscheck/coverage.mjs" \
  --input "$unit/crosscheck/Replay.tla" --input "$unit/crosscheck/replay.mjs" "$unit/Progress.tla"

pdd-kit tool tla spec-quality --unit Progress --phase plan --relation model \
  --source src/lib/progress.ts --spec "$unit/ProgressSpec.tla" --spot "$unit/ProgressSpots.tla" \
  --report "$lab/spec.json" --report "$lab/model.json" --report "$lab/diff.json" --out "$lab/gate.json"
