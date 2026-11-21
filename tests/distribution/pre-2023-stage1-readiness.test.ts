import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { readDistributionBundle } from "../../scripts/distribution-files";
import { sourceScope, sourceExclusions } from "../../scripts/source-inventory";
import { auditPre2023Readiness } from "../../scripts/audit-pre-2023-readiness";
import { stage1ContentReadiness, stage1ContentScope } from "../../scripts/audit-pre-2023-stage1";
// Negative controls mutate reports, never the verified source bundle or one another.
const audited = auditPre2023Readiness(readDistributionBundle(), JSON.parse(fs.readFileSync("scripts/source-evidence/ipa-pre-2023.json", "utf8")));
const full = () => structuredClone(audited);

test("stage1 retains six morning collections and three reviewed samples without changing the complete-scope audit", () => {
  const input = full(), before = structuredClone(input), report = stage1ContentReadiness(input);
  let held = 0;
  for (const {id, count} of stage1ContentScope) {
    const collection = report.collections.find(c => c.id === id)!;
    const sample = id.startsWith("2022-");
    const prefix = sample ? id.replace(/^2022-(apr|dec)-sample-([ab])$/, "sample-2022-$1-$2") : id;
    const numbers = Array.from({length: count}, (_, index) => index + 1);
    const declared = sourceScope.filter(source => source.startsWith(prefix + "-"));
    assert.deepEqual(declared.slice().sort(), numbers.map(n => prefix + "-" + n).sort(), id);
    const heldNumbers = numbers.filter(n => Object.hasOwn(sourceExclusions, prefix + "-" + n));
    if (sample) assert.deepEqual(heldNumbers, [], id);
    held += heldNumbers.length;
    assert.deepEqual(collection.questions.map(q => q.number), numbers, id);
    assert.equal(collection.ready, count - heldNumbers.length, id);
    for (const q of collection.questions) {
      const source = prefix + "-" + q.number;
      if (heldNumbers.includes(q.number)) {
        assert.equal(q.questionId, undefined, source);
        assert(q.pending.includes("missing_original") && q.pending.includes("rights"), source);
      } else {
        assert.equal(q.questionId, "question-ipa-" + source, source);
        assert(q.originalSemanticsReviewed, source);
        assert.deepEqual(q.pending, [], source);
      }
    }
  }
  assert.deepEqual(report.summary, { collections: 9, requestedUnits: 566, legacyMorningUnits: 480, sampleUnits: 86, ready: 566 - held });
  assert.equal(report.status, held ? "not_ready" : "ready");
  assert.equal(report.missingByCheck.missing_original ?? 0, held);
  assert.equal(report.missingByCheck.rights ?? 0, held);
  assert.equal(report.fullScope.status, "not_ready");
  assert.equal(report.fullScope.summary.requestedUnits, 3062);
  assert.deepEqual(report.fullScope.summary, before.summary);
  assert.equal(report.fullScope.summary.collections, 67);
  assert.deepEqual(input, before);
});
test("omitting, duplicating or renumbering collections/questions never shrinks stage1", () => {
  for (const scope of stage1ContentScope) {
    const missing = full(); missing.collections = missing.collections.filter(c => c.id !== scope.id);
    assert.throws(() => stage1ContentReadiness(missing), /STAGE1_SCOPE/);
    const duplicate = full(); duplicate.collections.push(duplicate.collections.find(c => c.id === scope.id)!);
    assert.throws(() => stage1ContentReadiness(duplicate), /STAGE1_SCOPE/);
    for (const change of ["drop", "duplicate", "outside", "count"] as const) {
      const input = full(), c = input.collections.find(c => c.id === scope.id)!;
      if (change === "drop") c.questions.pop();
      if (change === "duplicate") c.questions[0].number = c.questions[1].number;
      if (change === "outside") c.questions[0].number = scope.count + 1;
      if (change === "count") c.count--;
      assert.throws(() => stage1ContentReadiness(input), /STAGE1_COUNT/);
    }
  }
});
test("synthetic completed content controls leave later stages pending; any missing review or original reverses readiness", () => {
  // Synthetic report controls, never evidence of actual source/App acceptance.
  const input = full();
  for (const scope of stage1ContentScope) for (const q of input.collections.find(c => c.id === scope.id)!.questions) {
    q.questionId = `synthetic-${scope.id}-${q.number}`; q.originalSemanticsReviewed = true; q.pending = [];
  }
  assert.equal(stage1ContentReadiness(input).status, "ready");
  assert.equal(stage1ContentReadiness(input).fullScope.status, "not_ready");
  for (const missing of ["rights", "transcription", "originalSemantics", "generatorSemantics", "rendering", "generation_binding", "source_collection", "inactive_original"]) {
    const changed = structuredClone(input); changed.collections.find(c => c.id === "2017h29h-fe-am")!.questions[0].pending.push(missing);
    const report = stage1ContentReadiness(changed);
    assert.equal(report.status, "not_ready"); assert.equal(report.summary.ready, 565); assert.equal(report.missingByCheck[missing], 1);
  }
  for (const kind of ["questionId", "semantics"] as const) {
    const changed = structuredClone(input), q = changed.collections.find(c => c.id === "2017h29h-fe-am")!.questions[0];
    if (kind === "questionId") q.questionId = undefined; else q.originalSemanticsReviewed = false;
    assert.equal(stage1ContentReadiness(changed).status, "not_ready");
  }
});
