import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2016SpringAm66Definition as definition } from '../../../src/core/generators/legacy-2016-spring-am-66';
import type { Block } from '../../../src/core/types';
import { springAm66Review as review } from '../../fixtures/legacy-2016-spring-am-66-review';

function singleParagraph(blocks: Block[]) {
  assert.equal(blocks.length, 1);
  const [block] = blocks;
  assert.equal(block.type, 'paragraph');
  return block.text;
}

test('2016 spring AM 66 preserves the official answer and every choice role in the adapted reference', () => {
  assert.equal(definition.source, `2016h28h-fe-am-${review.sourceNumber}`);
  assert.equal(definition.sourceAnswer, review.sourceKey);
  assert.deepEqual(definition.reference, review.cases[0].values);
  const body = definition.build(definition.reference);
  assert.equal(review.alternatives[body.correctIndex!].label, review.sourceKey);
  assert.equal(singleParagraph(body.prompt), `${review.cases[0].term}の説明として、適切なものはどれか。`);
  assert.equal(body.choices.length, review.alternatives.length);
  assert.equal(body.answerParts, undefined);
  assert.equal(body.partAnswers, undefined);
});

test('2016 spring AM 66 independently classifies all four choices for every reviewed target', () => {
  assert.deepEqual(definition.fields, [{ name: 'caseIndex', minimum: 0, maximum: review.cases.length - 1 }]);
  const stems = new Set<string>();
  for (const { values, term, truth } of review.cases) {
    const body = definition.build(values);
    const stem = singleParagraph(body.prompt);
    assert.equal(stem, `${term}の説明として、適切なものはどれか。`);
    stems.add(stem);
    const choices = body.choices.map(singleParagraph);
    assert.equal(new Set(choices).size, review.alternatives.length);
    const matchingTerms = choices.map(choice => review.alternatives.filter(role =>
      role.mustExpress.every(requirement => requirement.test(choice))).map(role => role.term));
    assert.deepEqual(matchingTerms, review.alternatives.map(role => [role.term]));
    assert.deepEqual(matchingTerms.map(matches => matches.includes(term)), truth);
    assert.equal(truth.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, truth.indexOf(true));
    assert.ok(body.explanation.startsWith(`${term}は、`));
    assert.doesNotMatch(body.explanation, /[アイウエ](?:は、|では、|が正解)/);
    for (const role of review.alternatives) assert.match(body.explanation, role.explanationMustExpress);
  }
  assert.equal(stems.size, review.cases.length);
});

test('2016 spring AM 66 rejects values outside the reviewed case domain', () => {
  for (const values of [[], [-1], [4], [0.5], [NaN], [Infinity], [0, 1]]) {
    assert.throws(() => definition.build(values), /PARAMETER_CONSTRAINT/);
  }
});
