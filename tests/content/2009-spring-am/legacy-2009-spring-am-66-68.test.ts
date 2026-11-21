import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DataError } from '../../../src/core/errors';
import { legacy2009SpringAm66Definition as processes } from '../../../src/core/generators/legacy-2009-spring-am-66';
import { legacy2009SpringAm68Definition as approaches } from '../../../src/core/generators/legacy-2009-spring-am-68';
import type { Block } from '../../../src/core/types';
import official from '../../fixtures/legacy-2009-spring-am-official-answers.json';
import review from '../../fixtures/legacy-2009-spring-am-66-68-review.json';

const definitions = [processes, approaches];

function paragraph(blocks: readonly Block[]): string {
  assert.equal(blocks.length, 1);
  const block = blocks[0];
  assert(block.type === 'paragraph');
  return block.text;
}

test('2009年春期旧午前問66・68は原冊子と公式正答・分野の対応を維持する', () => {
  assert.equal(official.collectionId, review.collection);
  assert.equal(official.questionPaperSHA256, review.questionPaperSHA256);
  assert.equal(official.answerPaperSHA256, review.answerPaperSHA256);
  for (const [index, facts] of review.questions.entries()) {
    const row = official.records.find(entry => entry.number === facts.number);
    assert(row);
    const definition = definitions[index];
    assert.equal(definition.source, row.source);
    assert.equal(row.physicalPage, facts.physicalPage);
    assert.equal(row.officialArea, review.officialArea);
    assert.equal(row.officialKey, facts.officialKey);
    assert.equal(definition.sourceAnswer, row.officialKey);
    const reference = definition.build(definition.reference);
    assert.equal('アイウエ'[reference.correctIndex ?? -1], row.officialKey);
  }
});

for (const [index, facts] of review.questions.entries()) {
  test(`2009年春期旧午前問${facts.number}の全4条件で、四肢の役割を保って正答が一意に決まる`, () => {
    const definition = definitions[index];
    assert.equal(definition.fields.length, 1);
    assert.equal(definition.fields[0].minimum, 0);
    assert.equal(definition.fields[0].maximum, 3);
    const prompts = new Set<string>();
    const answers = new Set<number>();

    for (let input = 0; input < facts.roles.length; input++) {
      const body = definition.build([input]);
      assert.deepEqual(definition.build([input]), body);
      const stem = paragraph(body.prompt);
      assert(stem.startsWith(facts.targetPrefix) && stem.endsWith(facts.targetSuffix));
      const asked = stem.slice(facts.targetPrefix.length, -facts.targetSuffix.length);
      assert(facts.roles.some(role => role.term === asked));
      const choices = body.choices.map(paragraph);
      assert.equal(new Set(choices).size, 4);
      const outcomes = choices.map((option, position) => {
        const matches = facts.roles.filter(role => role.evidence.every(indicator => option.includes(indicator)));
        assert.equal(matches.length, 1);
        const [role] = matches;
        assert.equal(role.key, 'アイウエ'[position]);
        assert(facts.roles.every(candidate => !option.includes(candidate.term)));
        if (role.term === asked) return true;
        const others: Readonly<Partial<Record<string, string>>> = role.otherRoles;
        assert(others[asked]);
        return false;
      });
      assert.equal(outcomes.filter(Boolean).length, 1);
      assert.equal(body.correctIndex, outcomes.indexOf(true));
      assert(body.explanation.includes(asked));
      assert.equal(body.contexts, undefined);
      assert.equal(body.answerParts, undefined);
      prompts.add(stem);
      answers.add(outcomes.indexOf(true));
    }
    assert.equal(prompts.size, 4);
    assert.equal(answers.size, 4);
  });
}

test('2009年春期旧午前問66・68は範囲外の入力を拒否する', () => {
  for (const definition of definitions) {
    for (const values of [[], [1, 2], [-1], [4], [1.5], [NaN], [Infinity]]) {
      assert.throws(() => definition.build(values), (error: unknown) =>
        error instanceof DataError && error.code === 'PARAMETER_CONSTRAINT');
    }
  }
});
