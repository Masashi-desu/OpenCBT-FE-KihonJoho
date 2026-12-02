import test from "node:test";
import assert from "node:assert/strict";
import { bindQuestion } from "../../../src/core/generation";
import { recoveryAudit2025 } from "../../../src/core/generators/subject-b-2025-6";
import { verifyRecoveryAudit } from "../../fixtures/2025-b-6-recovery";

test("2025-b-6: the 24 tape schedules and ten independent audit alternatives retain a unique answer", () => {
  const seen = new Set<string>(), winners = new Set<number>();
  for (let scenario = 0; scenario < 3; scenario++) for (let full = 3; full <= 6; full++) for (const increments of [1, 2]) {
    const body = recoveryAudit2025.build([scenario, full, increments]);
    seen.add(JSON.stringify(body.prompt)); winners.add(verifyRecoveryAudit(body));
  }
  assert.equal(seen.size, 24); assert.deepEqual([...winners].sort(), [0, 3, 7]);
  const reference = recoveryAudit2025.build(recoveryAudit2025.reference);
  assert.equal(verifyRecoveryAudit(reference), 7);
  const abbreviations = { C: "CISO", O: "情報システム部の担当者", A: "内部監査室長" };
  const baseline = [
    "月4.25C", "月4.25O", "月4.25A", "月4.50C", "月4.50O",
    "火4.25O", "火4.25A", "火4.50C", "火4.50O", "火4.50A",
  ];
  assert.deepEqual(reference.choices.map(([block]) => {assert(block.type === "table"); return block.rows[0];}),
    baseline.map(row => [row[0] + "曜日の正午", row.slice(1, -1), abbreviations[row.at(-1) as keyof typeof abbreviations]]));
});

import { fixture } from "../../fixtures";
import { mixProfile } from "../../../src/core/mix-profile";
import { selectQuestions } from "../../../src/core/selection";
import { refOf, type Selection } from "../../../src/core/types";
import { publishedSourceScope } from "../../helpers/published-source-scope";

test("2025-b-6: annual practice, single-publication mixes and the current B pool admit the same edited family", () => {
  const b = fixture(), collection = "set-annual-2025-b", fixedId = "question-ipa-2025-b-6";
  const original = b.questions.find(q => q.id === fixedId); assert(original);
  assert.equal(original.origin.kind, "official_adaptation"); assert.equal(original.learning.area, "security");
  assert.deepEqual(original.origin.sourceRefs.map(r => r.locator.page), [14]);
  assert.deepEqual(original.prompt.attribution.sourceRefs.map(r => r.locator.page), [14, 15]);
  assert.deepEqual(original.assetRefs, []); assert.equal(original.correctAnswer.attribution.sourceRefs[0].locator.page, 1);
  assert.equal(original.choices.findIndex(c => c.id === original.correctAnswer.choiceId), 7);
  const annual: Selection = {subject:"B", kind:"annual", year:2025, sourceCollectionId:collection, mode:"practice", size:"public", bindingMode:"original_data"};
  const exam = selectQuestions(b, annual, q => q);
  assert.deepEqual(exam.questions.map(q => q.origin.sourceRefs[0].locator.questionNumber), ["1","2","3","4","5","6"]);
  assert.equal(exam.exam.questionCount, 6); assert.equal(exam.exam.timeLimitSeconds, 1800);
  const mix:Selection = {subject:"B", kind:"mix", mode:"practice", mixScope:"collection", mixProfileCollectionId:collection, size:"public", bindingMode:"generated_values"};
  const base = b.questions.find(q => q.origin.derivedFrom.some(r => r.questionId === fixedId)); assert(base);
  const template = b.templates.find(row => row.baseQuestionRef.questionId === base.id);
  assert(template);
  assert.equal(original.choiceShuffleAllowed, false);
  for (const scenario of [0, 1, 2]) {
    for (const fullHours of [3, 4, 5, 6]) {
      for (const quarterHours of [1, 2]) {
        const values = [scenario, fullHours, quarterHours];
        const bound = bindQuestion(base, template, values, "issued-recovery-audit", "2026-12-01T00:00:00Z");
        assert.equal(bound.choiceShuffleAllowed, false);
        assert.deepEqual(bound.choices.map(choice => choice.content.blocks), recoveryAudit2025.build(values).choices);
      }
    }
  }
  for (const size of ["public","full"] as const) {
    const selection = {...mix,size}, profile = mixProfile(b,selection), selected = selectQuestions(b,selection,q=>q);
    assert.deepEqual(profile.quota, size==="public"?{algorithm:5,security:1}:{algorithm:16,security:4});
    assert.equal(selected.exam.timeLimitSeconds,size==="public"?1800:6000);
    assert.equal(selected.questions.filter(q=>q.id===base.id).length, size==="public"?1:4);
  }
  const all = selectQuestions(b, {...mix,mixScope:"all",mixProfileCollectionId:undefined}, q=>q);
  assert.equal(all.set.questionRefs.length,publishedSourceScope.subjectPoolCounts.B);
  assert(all.set.questionRefs.some(r=>r.questionId===base.id && r.revision===base.revision));
  assert.deepEqual(base.origin.derivedFrom,[refOf(original)]);
});
