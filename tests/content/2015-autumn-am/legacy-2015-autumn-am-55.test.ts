import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DataError } from '../../../src/core/errors';
import { legacy2015AutumnAm55Definition as definition } from '../../../src/core/generators/legacy-2015-autumn-am-55';
import type { Block } from '../../../src/core/types';
import official from '../../fixtures/legacy-2015-autumn-am-official-answers.json';
import review from '../../fixtures/legacy-2015-autumn-am-55-review.json';

function paragraph(blocks: Block[]): string {
  assert.equal(blocks.length, 1);
  const block = blocks[0];
  assert.equal(block.type, 'paragraph');
  return block.text;
}

test('2015年秋期旧午前問55で公式のイと原問のローカル型を維持する', () => {
  const row = official.records.find(item => item.number === review.number);
  assert(row);
  assert.equal(definition.source, review.source);
  assert.equal(row.physicalPage, review.physicalPage);
  assert.equal(row.officialArea, review.officialArea);
  assert.equal(row.officialKey, review.officialAnswer);
  assert.equal(official.questionPaperSHA256, review.questionPaperSHA256);
  assert.equal(official.answerPaperSHA256, review.answerPaperSHA256);
  assert.equal(definition.sourceAnswer, row.officialKey);
  const fixed = definition.build(definition.reference);
  assert.match(paragraph(fixed.prompt), /ローカルサービスデスクに当てはまる/);
  assert.equal('アイウエ'[fixed.correctIndex ?? -1], row.officialKey);
});

test('2015年秋期旧午前問55は三類型を問い、中央統括を誤答として各肢を独立判定する', () => {
  assert.deepEqual(definition.fields, [{ name: 'サービスデスクの組織形態', minimum: 0, maximum: 2 }]);
  const prompts = new Set<string>();
  const answers = new Set<number>();
  for (let index = 0; index <= definition.fields[0].maximum; index++) {
    const body = definition.build([index]);
    assert.deepEqual(definition.build([index]), body);
    const prompt = paragraph(body.prompt);
    const asked = review.roles.find(role => role.target && prompt.endsWith(role.target + 'に当てはまるものはどれか。'));
    assert(asked?.target);
    const target = asked.target;
    const choices = body.choices.map(paragraph);
    assert.equal(new Set(choices).size, 4);
    const truth = choices.map((choice, position) => {
      const identifiedRoles = review.roles.filter(role => role.evidence.every(indicator => choice.includes(indicator)));
      assert.equal(identifiedRoles.length, 1);
      const [role] = identifiedRoles;
      assert.equal(role.label, 'アイウエ'[position]);
      assert(review.roles.every(other => !other.target || !choice.includes(other.target)));
      if (role.target === target) return true;
      const reject: Readonly<Partial<Record<string, string>>> = role.reject;
      assert(reject[target]);
      return false;
    });
    assert.deepEqual(truth.slice(3), [false]);
    assert.equal(truth.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, truth.indexOf(true));
    assert.match(body.explanation, /担当者の集約.*利用者への物理的な近さ.*分散した担当者と単一の受付.*本部による運営方針の統一/);
    assert.equal(body.answerParts, undefined);
    assert.equal(body.contexts, undefined);
    prompts.add(prompt);
    answers.add(truth.indexOf(true));
  }
  assert.equal(prompts.size, 3);
  assert.deepEqual([...answers].sort(), [0, 1, 2]);
});

test('2015年秋期旧午前問55の三条件以外の入力を拒否する', () => {
  for (const values of [[], [1, 2], [-1], [3], [1.5], [NaN], [Infinity]]) {
    assert.throws(() => definition.build(values), (error: unknown) =>
      error instanceof DataError && error.code === 'PARAMETER_CONSTRAINT');
  }
});
