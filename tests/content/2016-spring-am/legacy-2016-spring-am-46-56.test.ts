import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2016SpringAm46Definition as design } from '../../../src/core/generators/legacy-2016-spring-am-46';
import { legacy2016SpringAm56Definition as incident } from '../../../src/core/generators/legacy-2016-spring-am-56';
import type { Block } from '../../../src/core/types';
import { designReview, incidentReview } from '../../fixtures/legacy-2016-spring-am-46-56-review';

function singleParagraph(blocks: Block[]) {
  assert.equal(blocks.length, 1);
  const [block] = blocks;
  assert.equal(block.type, 'paragraph');
  return block.text;
}

test('2016 spring AM 46 distinguishes high-level architecture, agreement, detailed design and requirements analysis in every case', () => {
  assert.equal(design.source, '2016h28h-fe-am-46');
  assert.equal(design.sourceAnswer, designReview.officialKey);
  assert.deepEqual(design.reference, [0]);
  assert.deepEqual(design.fields, [{ name: 'caseIndex', minimum: 0, maximum: 3 }]);
  const stems = new Set<string>();
  for (const { value, focus, role, truth } of designReview.cases) {
    const body = design.build([value]);
    const stem = singleParagraph(body.prompt);
    stems.add(stem);
    assert.ok(stem.endsWith(`${focus}ときに適切な作業はどれか。`));
    const choices = body.choices.map(singleParagraph);
    assert.equal(new Set(choices).size, 4);
    const matchingRoles = choices.map(choice => designReview.roles.filter((_, index) =>
      designReview.clues[index].every(clue => clue.test(choice))));
    assert.deepEqual(matchingRoles, designReview.roles.map(candidate => [candidate]));
    const actualTruth = matchingRoles.map(matches => matches.includes(role));
    assert.deepEqual(actualTruth, truth);
    assert.equal(actualTruth.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, actualTruth.indexOf(true));
    assert.ok(body.explanation.startsWith(`${focus}ときは、`));
    assert.match(body.explanation, /上位構成と、それを成り立たせる構成要素/);
  }
  assert.equal(stems.size, designReview.cases.length);
  assert.equal('アイウエ'[design.build([0]).correctIndex!], designReview.officialKey);
});

test('2016 spring AM 56 follows only triggering incidents and retains trace history after closure', () => {
  assert.equal(incident.source, '2016h28h-fe-am-56');
  assert.equal(incident.sourceAnswer, incidentReview.officialKey);
  assert.equal(incident.answerVariation, 'fixed');
  assert.deepEqual(incident.reference, [0]);
  assert.deepEqual(incident.fields, [{ name: 'caseIndex', minimum: 0, maximum: 3 }]);
  const stimuli = new Set<string>(), decisions = new Set<string>();
  for (const { value, premise, trace } of incidentReview.cases) {
    const body = incident.build([value]);
    const stem = singleParagraph(body.prompt);
    stimuli.add(stem);
    assert.match(stem, premise);
    assert.match(stem, /インシデントの記録と問題の記録の関係について、適切なものはどれか。$/);
    const choices = body.choices.map(singleParagraph);
    assert.equal(new Set(choices).size, 4);
    for (const { index, clues } of incidentReview.falseDescriptions)
      for (const clue of clues) assert.match(choices[index], clue);
    const actualTruth = choices.map(choice => trace.test(choice));
    assert.deepEqual(actualTruth, incidentReview.truth);
    assert.equal(actualTruth.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, actualTruth.indexOf(true));
    decisions.add(choices[actualTruth.indexOf(true)]);
    assert.match(body.explanation, /JIS Q 20000-1:2012は.*記録して管理する手続を求める/);
    assert.match(body.explanation, /参照はITIL 2011の問題記録で示される運用/);
    assert.match(body.explanation, /日時や関連機器などは.*項目の例/);
    assert.match(body.explanation, /関連する記録数を一件に限定する必要はない/);
  }
  assert.equal(stimuli.size, incidentReview.cases.length);
  assert.equal(decisions.size, incidentReview.cases.length);
  assert.equal('アイウエ'[incident.build([0]).correctIndex!], incidentReview.officialKey);
});

test('2016 spring AM 46 and 56 reject unreviewed selectors and do not rely on choice labels', () => {
  for (const definition of [design, incident]) {
    for (const values of [[], [-1], [4], [0.5], [NaN], [Infinity], [0, 1]]) {
      assert.throws(() => definition.build(values), /PARAMETER_CONSTRAINT/);
    }
    for (let value = 0; value <= 3; value++) {
      const body = definition.build([value]);
      assert.equal(body.answerParts, undefined);
      assert.equal(body.partAnswers, undefined);
      assert.doesNotMatch(body.explanation, /[アイウエ](?:は、|では、|が正解)/);
    }
  }
});
