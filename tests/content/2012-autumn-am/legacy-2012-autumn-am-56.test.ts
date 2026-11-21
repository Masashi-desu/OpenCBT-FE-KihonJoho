import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DataError } from '../../../src/core/errors';
import { legacy2012AutumnAm56Definition as definition } from '../../../src/core/generators/legacy-2012-autumn-am-56';
import official from '../../fixtures/legacy-2012-autumn-am-official-answers.json';
import review from '../../fixtures/legacy-2012-autumn-am-56-review.json';

test('2012年秋期旧午前問56は公式の原冊子と正答の対応を維持する', () => {
  const record = official.records.find(row => row.number === review.number);
  assert(record);
  assert.equal(official.collectionId, review.collectionId);
  assert.equal(official.questionPaperSHA256, review.questionPaperSHA256);
  assert.equal(official.answerPaperSHA256, review.answerPaperSHA256);
  assert.equal(record.source, definition.source);
  assert.equal(record.physicalPage, review.physicalPage);
  assert.equal(record.officialArea, review.officialArea);
  assert.equal(record.officialKey, review.officialKey);
  assert.equal(record.officialKey, definition.sourceAnswer);
  const original = definition.build(definition.reference);
  assert.equal('アイウエ'[original.correctIndex ?? -1], record.officialKey);
});

test('2012年秋期旧午前問56の三つのプロセスで四肢の役割と正答の一意性を維持する', () => {
  const targets = review.choiceRoles.filter(role => role.kind === 'process');
  const testedTargets = new Set<string>();
  assert.equal(definition.fields.length, 1);
  assert.equal(definition.fields[0].minimum, 0);
  assert.equal(definition.fields[0].maximum, targets.length - 1);

  for (const [index] of targets.entries()) {
    const body = definition.build([index]);
    assert.deepEqual(definition.build([index]), body);
    assert.equal(body.prompt.length, 1);
    const [stem] = body.prompt;
    assert(stem.type === 'paragraph');
    const asked = /^ITIL v3で，(.+)プロセスが目標とするものはどれか。$/.exec(stem.text)?.[1];
    assert(asked && targets.some(target => target.name === asked));
    testedTargets.add(asked);
    assert.equal(body.choices.length, 4);

    const matchedRoles = body.choices.map((blocks, choiceIndex) => {
      assert.equal(blocks.length, 1);
      const [option] = blocks;
      assert(option.type === 'paragraph');
      const matched = review.choiceRoles.filter(role => role.indicators.every(token => option.text.includes(token)));
      assert.equal(matched.length, 1);
      assert.equal(matched[0].key, 'アイウエ'[choiceIndex]);
      assert(review.choiceRoles.every(({ name }) => !option.text.includes(name)));
      return matched[0].name;
    });
    assert.equal(matchedRoles.filter(role => role === asked).length, 1);
    assert.equal(body.correctIndex, matchedRoles.indexOf(asked));
    assert(body.explanation.startsWith(asked));
    assert(review.choiceRoles.every(({ name }) => body.explanation.includes(name)));
    assert.equal(body.answerParts, undefined);
  }
  assert.deepEqual(testedTargets, new Set(targets.map(({ name }) => name)));
});

test('2012年秋期旧午前問56はサービスデスクと他の範囲外入力を拒否する', () => {
  for (const values of [[], [0, 0], [-1], [3], [1.5], [NaN], [Infinity]]) {
    assert.throws(() => definition.build(values), (error: unknown) =>
      error instanceof DataError && error.code === 'PARAMETER_CONSTRAINT');
  }
});
