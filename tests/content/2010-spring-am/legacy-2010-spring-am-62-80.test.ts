import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DataError } from '../../../src/core/errors';
import { legacy2008SpringAm69Definition as earlierSequence } from '../../../src/core/generators/legacy-2008-spring-am-69';
import { legacy2010SpringAm62Definition as conceptDefinition } from '../../../src/core/generators/legacy-2010-spring-am-62';
import { legacy2010SpringAm80Definition as sequenceDefinition } from '../../../src/core/generators/legacy-2010-spring-am-80';
import type { Block } from '../../../src/core/types';
import official from '../../fixtures/legacy-2010-spring-am-official-answers.json';
import review from '../../fixtures/legacy-2010-spring-am-62-80-review.json';

function paragraph(blocks: readonly Block[]): string {
  assert.equal(blocks.length, 1);
  const block = blocks[0];
  assert(block.type === 'paragraph');
  return block.text;
}

test('2010年春期旧午前問62・80はそれぞれの公式出典・正答エ・ストラテジ系を維持する', () => {
  assert.equal(official.collectionId, review.collection);
  assert.equal(official.questionPaperSHA256, review.questionPaperSHA256);
  assert.equal(official.answerPaperSHA256, review.answerPaperSHA256);
  for (const [definition, facts] of [[conceptDefinition, review.concepts], [sequenceDefinition, review.sequence]] as const) {
    const row = official.records.find(record => record.number === facts.number);
    assert(row);
    assert.equal(definition.source, row.source);
    assert.equal(row.physicalPage, facts.physicalPage);
    assert.equal(row.officialArea, review.officialArea);
    assert.equal(row.officialKey, facts.officialAnswer);
    assert.equal(definition.sourceAnswer, row.officialKey);
    const reference = definition.build(definition.reference);
    assert.equal('アイウエ'[reference.correctIndex ?? -1], row.officialKey);
  }
});

test('2010年春期旧午前問62は説明から原問の四つの名称を選び全4条件で正答が一意になる', () => {
  const facts = review.concepts.choices;
  assert.deepEqual(conceptDefinition.fields, [{ name: '説明する経営上の考え方', minimum: 0, maximum: 3 }]);
  const prompts = new Set<string>();
  const answers = new Set<number>();
  for (let index = 0; index < facts.length; index++) {
    const body = conceptDefinition.build([index]);
    assert.deepEqual(conceptDefinition.build([index]), body);
    const stem = paragraph(body.prompt);
    assert.match(stem, /この説明に当てはまるものはどれか。$/);
    const described = facts.filter(fact => fact.evidence.every(detail => stem.includes(detail)));
    assert.equal(described.length, 1);
    const [meaning] = described;
    assert(facts.every(fact => !stem.includes(fact.term)));
    const options = body.choices.map(paragraph);
    assert.deepEqual(options, facts.map(fact => fact.term));
    const rejects: Readonly<Partial<Record<string, string>>> = meaning.others;
    const outcomes = options.map(term => {
      if (term === meaning.term) return true;
      assert(rejects[term]);
      return false;
    });
    assert.equal(outcomes.filter(Boolean).length, 1);
    const correct = outcomes.indexOf(true);
    assert.equal(body.correctIndex, correct);
    assert.equal('アイウエ'[correct], meaning.key);
    assert(body.explanation.includes(meaning.term));
    assert.equal(body.contexts, undefined);
    assert.equal(body.answerParts, undefined);
    prompts.add(stem);
    answers.add(correct);
  }
  assert.equal(prompts.size, 4);
  assert.equal(answers.size, 4);
});

test('2010年春期旧午前問80は2008年の検証済み解法を使いながら原問IDと冊子の参照を分ける', () => {
  const facts = review.sequence;
  assert.equal(earlierSequence.source, facts.canonicalSource);
  assert.equal(sequenceDefinition.source, '2010h22h-fe-am-80');
  assert.match(sequenceDefinition.notes, /原冊子p\.35/);
  assert.match(earlierSequence.notes, /原冊子p\.29/);
  assert.deepEqual(sequenceDefinition.reference, earlierSequence.reference);
  assert.deepEqual(sequenceDefinition.fields, earlierSequence.fields);
  assert.equal(sequenceDefinition.answerVariation, 'fixed');
  const prompts = new Set<string>();
  for (let index = 0; index <= 3; index++) {
    const body = sequenceDefinition.build([index]);
    assert.deepEqual(body, earlierSequence.build([index]));
    const [heading, ...steps] = body.prompt.map(block => paragraph([block]));
    assert.match(heading, /JIS Q 27001:2006で扱うISMSの確立/);
    assert.equal(steps.length, 3);
    assert(steps[0].startsWith('①') && steps[0].includes('適用宣言書'));
    assert(steps[1].startsWith('②') && steps[1].includes('対策'));
    assert(steps[2].startsWith('③') && steps[2].includes('起こりやすさ'));
    const orders = body.choices.map(choice => paragraph(choice).split('→'));
    assert.deepEqual(orders, facts.orders);
    const outcomes = orders.map(order => {
      const positions = new Map(order.map((step, position) => [step, position]));
      assert.equal(positions.size, 3);
      return facts.precedence.every(([before, after]) => {
        const from = positions.get(before);
        const to = positions.get(after);
        assert(from !== undefined && to !== undefined);
        return from < to;
      });
    });
    assert.deepEqual(outcomes, [false, false, false, true]);
    assert.equal(body.correctIndex, outcomes.indexOf(true));
    prompts.add(heading);
  }
  assert.equal(prompts.size, 4);
});

test('2010年春期旧午前問62・80は範囲外の値を対象の問番号で拒否する', () => {
  for (const [definition, number] of [[conceptDefinition, 62], [sequenceDefinition, 80]] as const) {
    for (const values of [[], [0, 1], [-1], [4], [1.5], [NaN], [Infinity]]) {
      assert.throws(() => definition.build(values), (error: unknown) =>
        error instanceof DataError && error.code === 'PARAMETER_CONSTRAINT' && error.message.includes('2010年度春期旧午前問' + number));
    }
  }
});
