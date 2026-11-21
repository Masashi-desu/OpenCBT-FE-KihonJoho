import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2018SpringAm47Definition as definition } from '../../../src/core/generators/legacy-2018-spring-am-47';
import type { Block } from '../../../src/core/types';
import { springAm47Review as review } from '../../fixtures/legacy-2018-spring-am-47-review';

function singleParagraph(blocks: Block[]) {
  assert.equal(blocks.length, 1);
  const [block] = blocks;
  assert.equal(block.type, 'paragraph');
  return block.text;
}

test('2018 spring AM 47 retains the individual 2018 source and its official answer', () => {
  assert.equal(definition.source, `2018h30h-fe-am-${review.questionNumber}`);
  assert.equal(definition.sourceAnswer, review.sourceKey);
  assert.deepEqual(definition.reference, [0]);
  const body = definition.build(definition.reference);
  assert.match(singleParagraph(body.prompt), /ソフトウェア方式設計を行うときに適切な作業はどれか。$/);
  assert.equal(body.choices.length, review.choiceRoles.length);
  assert.equal('アイウエ'[body.correctIndex!], review.sourceKey);
  assert.equal(body.answerParts, undefined);
  assert.equal(body.partAnswers, undefined);
});

test('2018 spring AM 47 independently classifies the four work products in every authored context', () => {
  assert.deepEqual(definition.fields, [{ name: 'caseIndex', minimum: 0, maximum: 3 }]);
  const stems = new Set<string>();
  for (const { value, focus, role, truth } of review.cases) {
    const body = definition.build([value]);
    const stem = singleParagraph(body.prompt);
    stems.add(stem);
    assert.ok(stem.endsWith(`${focus}ときに適切な作業はどれか。`));
    const choices = body.choices.map(singleParagraph);
    assert.equal(new Set(choices).size, review.choiceRoles.length);
    const matches = choices.map(choice => review.choiceRoles.filter((_, index) =>
      review.roleEvidence[index].every(clue => clue.test(choice))));
    assert.deepEqual(matches, review.choiceRoles.map(candidate => [candidate]));
    const actualTruth = matches.map(matchingRoles => matchingRoles.includes(role));
    assert.deepEqual(actualTruth, truth);
    assert.equal(actualTruth.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, actualTruth.indexOf(true));
    assert.ok(body.explanation.startsWith(`${focus}ときは、`));
    assert.match(body.explanation, /上位構造と個々の構成要素/);
    assert.match(body.explanation, /一つの構成要素の処理を、実際のコードへ移せる粒度/);
    assert.doesNotMatch(body.explanation, /[アイウエ](?:は、|では、|が正解)/);
  }
  assert.equal(stems.size, review.cases.length);
});

test('2018 spring AM 47 rejects selectors outside its reviewed domain', () => {
  for (const values of [[], [-1], [4], [0.5], [NaN], [Infinity], [0, 1]]) {
    assert.throws(() => definition.build(values), /PARAMETER_CONSTRAINT/);
  }
});
