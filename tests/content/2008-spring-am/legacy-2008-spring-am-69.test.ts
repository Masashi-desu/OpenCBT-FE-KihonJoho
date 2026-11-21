import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DataError } from '../../../src/core/errors';
import { legacy2008SpringAm69Definition as definition } from '../../../src/core/generators/legacy-2008-spring-am-69';
import type { Block } from '../../../src/core/types';
import official from '../../fixtures/legacy-2008-spring-am-official-answers.json';
import review from '../../fixtures/legacy-2008-spring-am-69-review.json';

function paragraph(blocks: readonly Block[]): string {
  assert.equal(blocks.length, 1);
  const block = blocks[0];
  assert(block.type === 'paragraph');
  return block.text;
}

function unfulfilledRequirements(order: string[]): string[] {
  const existingArtifacts = new Set<string>();
  const missing: string[] = [];
  for (const symbol of order) {
    const role = review.roles.find(record => record.symbol === symbol);
    assert(role);
    for (const required of role.requires) {
      if (!existingArtifacts.has(required)) missing.push(role.artifact + 'に必要な' + required);
    }
    existingArtifacts.add(role.artifact);
  }
  return missing;
}

test('2008年春期旧午前問69の原問番号・出典・公式のエを維持する', () => {
  const row = official.records.find(record => record.number === review.number);
  assert(row);
  assert.equal(definition.source, review.source);
  assert.equal(row.source, review.source);
  assert.equal(row.physicalPage, review.physicalPage);
  assert.equal(row.printedPage, review.printedPage);
  assert.equal(row.officialKey, review.officialKey);
  assert.equal(official.questionPaperSHA256, review.questionPaperSHA256);
  assert.equal(official.answerPaperSHA256, review.answerPaperSHA256);
  const original = definition.build(definition.reference);
  assert.equal(definition.sourceAnswer, row.officialKey);
  assert.equal('アイウエ'[original.correctIndex ?? -1], row.officialKey);
  assert.match(paragraph([original.prompt[0]]), /^JIS Q 27001:2006で扱うISMSの確立について/);
});

test('2008年春期旧午前問69の全条件で手順の成果物の依存を検証し四肢を判定する', () => {
  assert.deepEqual(definition.fields, [{ name: 'ISMSを確立する場面', minimum: 0, maximum: 3 }]);
  assert.equal(definition.answerVariation, 'fixed');
  const seen = new Set<string>();
  for (let index = 0; index <= review.applications.length; index++) {
    const body = definition.build([index]);
    assert.deepEqual(definition.build([index]), body);
    assert.equal(body.prompt.length, 4);
    const [stem, ...steps] = body.prompt.map(block => paragraph([block]));
    assert.match(stem, /JIS Q 27001:2006で扱うISMSの確立.*①〜③の作業を行う順序/);
    for (const [position, role] of review.roles.entries()) {
      const step = steps[position];
      assert(step.startsWith(role.symbol + '　'));
      for (const fact of role.evidence) assert(step.includes(fact), role.section + ' ' + fact);
    }
    if (index > 0) {
      const context = review.applications[index - 1];
      assert(stem.startsWith(context.asset));
      for (const risk of context.riskEvidence) assert(steps[2].includes(risk));
      for (const objective of context.objectiveEvidence) assert(steps[1].includes(objective));
      for (const measure of context.measureEvidence) {
        assert(steps[0].includes(measure));
        assert(steps[1].includes(measure));
        assert(body.explanation.includes(measure));
      }
    }
    assert.equal(body.choices.length, 4);
    const violations = body.choices.map((choice, position) => {
      const order = paragraph(choice).split('→');
      const original = review.choices[position];
      assert.equal(original.label, 'アイウエ'[position]);
      assert.deepEqual(order, original.order);
      assert.deepEqual([...new Set(order)].sort(), review.roles.map(role => role.symbol).sort());
      const missing = unfulfilledRequirements(order);
      assert.deepEqual(missing, original.violatedRequirements);
      return missing.length;
    });
    assert.equal(violations.filter(count => count === 0).length, 1);
    assert.equal(body.correctIndex, violations.indexOf(0));
    assert.match(body.explanation, /③.*評価.*②.*管理目的と対策.*①.*適用宣言書/);
    assert.equal(body.contexts, undefined);
    assert.equal(body.answerParts, undefined);
    seen.add(stem);
  }
  assert.equal(seen.size, 4);
});

test('2008年春期旧午前問69の入力域外を拒否する', () => {
  for (const values of [[], [1, 2], [-1], [4], [1.5], [NaN], [Infinity]]) {
    assert.throws(() => definition.build(values), (error: unknown) =>
      error instanceof DataError && error.code === 'PARAMETER_CONSTRAINT');
  }
});
