import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2014AutumnAm66Definition as definition } from '../../../src/core/generators/legacy-2014-autumn-am-66';
import type { Block } from '../../../src/core/types';
import { autumn2014FrameActivityReview as review } from '../../fixtures/legacy-2014-autumn-am-66-review';

function singleText(blocks: readonly Block[]): string {
  assert.equal(blocks.length, 1);
  const [block] = blocks;
  assert.equal(block.type, 'paragraph');
  return block.text;
}

function verifyActivity(body: ReturnType<typeof definition.build>, reviewedCase: (typeof review.cases)[number]) {
  const stem = singleText(body.prompt);
  assert.match(stem, /自治体.*体育館.*予約システム/);
  assert.match(stem, /共通フレーム2013.*要件定義プロセス.*利害関係者の識別.*要件の識別.*要件の評価.*要件の合意/);
  assert.equal(body.answerParts, undefined);
  const selectedName = /この例で「([^」]+)」に当たる作業はどれか。$/.exec(stem)?.[1];
  const selected = review.roles.find(role => role.activity === selectedName);
  assert.ok(selected);
  assert.equal(selected.id, reviewedCase.target);

  const choices = body.choices.map(singleText);
  const classifications = choices.map(choice => review.roles
    .filter(role => role.work.every(predicate => predicate.test(choice))).map(role => role.id));
  assert.deepEqual(classifications, review.roles.map(role => [role.id]));
  const truth = classifications.map(matches => matches.some(role => role === selected.id));
  assert.deepEqual(truth, reviewedCase.expectedTruth);
  assert.equal(truth.filter(Boolean).length, 1);
  assert.equal(body.correctIndex, truth.indexOf(true));
  assert.ok(body.explanation.startsWith(`${selected.activity}は、`));
  const explanations = body.explanation.split('。').filter(Boolean);
  assert.equal(explanations.length, review.roles.length);
  for (const role of review.roles) {
    const match = explanations.find(line => line.startsWith(`${role.activity}は、`));
    assert.ok(match);
    assert.match(match, role.reason);
  }
  assert.doesNotMatch(body.explanation, /[アイウエ](?:は、|が正解)/);
  return stem;
}

test('2014秋旧午前問66の独立事例は公式正答と四肢の役割を維持する', () => {
  assert.equal(definition.source, `2014h26a-fe-am-${review.officialNumber}`);
  assert.equal(definition.sourceAnswer, review.officialAnswer);
  assert.deepEqual(definition.reference, review.cases[0].values);
  const body = definition.build(definition.reference);
  verifyActivity(body, review.cases[0]);
  assert.equal('アイウエ'[body.correctIndex!], review.officialAnswer);
});

test('2014秋旧午前問66は各活動について本文で問う対象と四肢の真偽を検証する', () => {
  assert.deepEqual(definition.fields, [{ name: 'caseIndex', minimum: 0, maximum: review.cases.length - 1 }]);
  const stems = new Set(review.cases.map(row => verifyActivity(definition.build([...row.values]), row)));
  assert.equal(stems.size, review.cases.length);
  const base = definition.build([0]);
  assert.throws(() => verifyActivity({ ...base, correctIndex: 1 }, review.cases[0]));
  assert.throws(() => verifyActivity({ ...base, choices: [base.choices[0], base.choices[2], base.choices[1], base.choices[3]] }, review.cases[0]));
  assert.throws(() => verifyActivity({ ...base, explanation: base.explanation.replace('了承を得る', '評価する') }, review.cases[0]));
});

test('2014秋旧午前問66は査読していない条件を拒む', () => {
  for (const values of [[], [-1], [4], [0.5], [NaN], [Infinity], [0, 1]]) {
    assert.throws(() => definition.build(values), /PARAMETER_CONSTRAINT/);
  }
});
