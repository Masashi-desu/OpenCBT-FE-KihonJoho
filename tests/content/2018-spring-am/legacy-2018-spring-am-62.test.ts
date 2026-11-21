import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DataError } from '../../../src/core/errors';
import { legacy2018SpringAm62Definition as definition } from '../../../src/core/generators/legacy-2018-spring-am-62';
import type { Block } from '../../../src/core/types';
import review from '../../fixtures/legacy-2018-spring-am-62-review.json';

function paragraph(blocks: Block[]): string {
  assert.equal(blocks.length, 1);
  const block = blocks[0];
  assert(block.type === 'paragraph');
  return block.text;
}

test('2018年春期旧午前問62の独立記述は公式のエとストラテジ系を維持する', () => {
  assert.equal(definition.source, review.source);
  const key = review.officialKey;
  assert.equal(review.number, 62);
  assert.equal(review.officialArea, 'strategy');
  const fixed = definition.build(definition.reference);
  assert.match(paragraph(fixed.prompt), /^SOAの説明/);
  assert.equal(definition.sourceAnswer, key);
  assert.equal('アイウエ'[fixed.correctIndex ?? -1], key);
});

test('2018年春期旧午前問62の四条件すべてで四肢の意味と正答の一意性を照合する', () => {
  assert.deepEqual(definition.fields, [{ name: '説明を選ぶ対象', minimum: 0, maximum: 3 }]);
  const prompts = new Set<string>();
  const answers = new Set<number>();
  for (let index = 0; index < review.roles.length; index++) {
    const body = definition.build([index]);
    assert.deepEqual(definition.build([index]), body);
    const stem = paragraph(body.prompt);
    assert.match(stem, /の説明として，適切なものはどれか。$/);
    const asked = review.roles.find(role => stem.startsWith(role.term + 'の説明'));
    assert(asked);
    const choices = body.choices.map(paragraph);
    assert.equal(new Set(choices).size, 4);
    const correct = choices.map((choice, position) => {
      const fits = review.roles.filter(role => role.evidence.every(fact => choice.includes(fact)));
      assert.equal(fits.length, 1);
      const [role] = fits;
      assert.equal(role.label, 'アイウエ'[position]);
      assert(review.roles.every(other => !choice.includes(other.term)));
      if (role.term === asked.term) return true;
      const falseByTerm: Readonly<Partial<Record<string, string>>> = role.comparedRoles;
      assert(falseByTerm[asked.term]);
      return false;
    });
    assert.equal(correct.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, correct.indexOf(true));
    for (const point of asked.explanationEvidence) assert(body.explanation.includes(point));
    assert.equal(body.contexts, undefined);
    assert.equal(body.answerParts, undefined);
    prompts.add(stem);
    answers.add(correct.indexOf(true));
  }
  assert.equal(prompts.size, 4);
  assert.equal(answers.size, 4);
});

test('2018年春期旧午前問62の対象の入力域外を拒否する', () => {
  for (const values of [[], [1, 2], [-1], [4], [2.5], [NaN], [Infinity]]) {
    assert.throws(() => definition.build(values), (error: unknown) =>
      error instanceof DataError && error.code === 'PARAMETER_CONSTRAINT');
  }
});
