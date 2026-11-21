import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2018SpringAm39Definition as definition } from '../../../src/core/generators/legacy-2018-spring-am-39';
import type { Block } from '../../../src/core/types';
import { springAm39Review as review } from '../../fixtures/legacy-2018-spring-am-39-review';

function singleParagraph(blocks: Block[]) {
  assert.equal(blocks.length, 1);
  const [block] = blocks;
  assert.equal(block.type, 'paragraph');
  return block.text;
}

test('2018 spring AM 39 retains the specified edition, four source terms and official answer in the adapted reference', () => {
  assert.equal(definition.source, `2018h30h-fe-am-${review.questionNumber}`);
  assert.equal(definition.sourceAnswer, review.sourceKey);
  assert.deepEqual(definition.reference, review.cases[0].values);
  const body = definition.build(definition.reference);
  assert.ok(singleParagraph(body.prompt).startsWith(review.edition));
  assert.deepEqual(body.choices.map(singleParagraph), review.choices);
  assert.equal(review.labels[body.correctIndex!], review.sourceKey);
  assert.equal(body.answerParts, undefined);
  assert.equal(body.partAnswers, undefined);
});

test('2018 spring AM 39 independently classifies all four properties for each authored situation', () => {
  assert.deepEqual(definition.fields, [{ name: 'caseIndex', minimum: 0, maximum: review.cases.length - 1 }]);
  const stems = new Set<string>();
  for (const { values, expectedTerm, truth } of review.cases) {
    const body = definition.build(values);
    const stem = singleParagraph(body.prompt);
    stems.add(stem);
    assert.ok(stem.startsWith(review.edition));
    assert.match(stem, /着目している特性を表す用語はどれか。$/);
    assert.doesNotMatch(stem, /定義されて|規格の定義文|主張するとおり/);
    assert.deepEqual(body.choices.map(singleParagraph), review.choices);
    for (const term of review.choices) assert.ok(!stem.includes(term), term);
    const matchingCriteria = review.criteria.map(criteria => criteria.observations.every(pattern => pattern.test(stem)));
    assert.deepEqual(matchingCriteria, truth);
    assert.equal(matchingCriteria.filter(Boolean).length, 1);
    const correctIndex = matchingCriteria.indexOf(true);
    assert.equal(body.correctIndex, correctIndex);
    assert.equal(review.choices[correctIndex], expectedTerm);
    assert.ok(body.explanation.startsWith(`${expectedTerm}は、`));
    assert.match(body.explanation, review.criteria[correctIndex].explanation);
    assert.doesNotMatch(body.explanation, /[アイウエ](?:は、|では、|が正解)/);
  }
  assert.equal(stems.size, review.cases.length);
});

test('2018 spring AM 39 rejects unreviewed case selectors', () => {
  for (const values of [[], [-1], [4], [0.5], [NaN], [Infinity], [0, 1]]) {
    assert.throws(() => definition.build(values), /PARAMETER_CONSTRAINT/);
  }
});
