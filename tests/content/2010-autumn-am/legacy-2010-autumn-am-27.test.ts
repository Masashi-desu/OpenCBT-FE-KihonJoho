import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2010AutumnAm27Definition as definition } from '../../../src/core/generators/legacy-2010-autumn-am-27';
import type { Block } from '../../../src/core/types';
import { autumn2010UsabilityReview as review } from '../../fixtures/legacy-2010-autumn-am-27-review';

function paragraph(block: Block) {
  assert.equal(block.type, 'paragraph');
  return block.text;
}

function verify(body: ReturnType<typeof definition.build>, expected: typeof review.cases[number]) {
  assert.equal(body.prompt.length, 2);
  const [context, goal] = body.prompt.map(paragraph);
  for (const evidence of review.commonContext) assert.match(context, evidence);
  assert.match(goal, /この目的に最も適した方法はどれか。$/);
  if (expected.values[0] === 0) assert.equal(goal, review.baselineGoal);
  const choices = body.choices.map(blocks => {
    assert.equal(blocks.length, 1);
    return paragraph(blocks[0]);
  });
  assert.deepEqual(choices, review.methods.map(method => method.choice));
  assert.equal(body.answerParts, undefined);
  const truth = choices.map(choice => review.methods.find(method => method.choice === choice)!
    .signals.every(signal => signal.test(goal)));
  assert.deepEqual(truth, expected.truth);
  assert.equal(truth.filter(Boolean).length, 1);
  assert.equal(body.correctIndex, truth.indexOf(true));
  assert.ok(body.explanation.startsWith(choices[truth.indexOf(true)] + '：'));
  for (const method of review.methods) {
    const explanation = body.explanation.split('\n').find(line => line.startsWith(method.choice + '：'));
    assert.ok(explanation);
    assert.match(explanation, method.rationale);
  }
  return goal;
}

test('2010秋旧午前問27は1999年版の使用性の3観点と公式正答を維持する', () => {
  assert.equal(definition.source, review.source);
  assert.equal(definition.sourceAnswer, review.officialAnswer);
  assert.deepEqual(definition.reference, [0]);
  const baseline = definition.build(definition.reference);
  verify(baseline, review.cases[0]);
  assert.equal('アイウエ'[baseline.correctIndex!], review.officialAnswer);
});

test('2010秋旧午前問27は全方法の成立条件を照合し、目的や正答の取り違えを検出する', () => {
  assert.deepEqual(definition.fields, [{ name: 'caseIndex', minimum: 0, maximum: 3 }]);
  assert.equal(new Set(review.cases.map(row => verify(definition.build([...row.values]), row))).size, 4);
  const baseline = definition.build([0]);
  assert.throws(() => verify({ ...baseline, correctIndex: 2 }, review.cases[0]));
  assert.throws(() => verify({ ...baseline, prompt: [baseline.prompt[0], definition.build([2]).prompt[1]] }, review.cases[0]));
  const addedConstraint = review.baselineGoal.replace(' この目的', ' 理由を本人の言葉で知りたい。 この目的');
  assert.throws(() => verify({ ...baseline, prompt: [baseline.prompt[0], { type: 'paragraph', text: addedConstraint }] }, review.cases[0]));
  const withoutEfficiency = paragraph(baseline.prompt[0]).replace('そのための時間や手間（効率）、', '');
  assert.throws(() => verify({ ...baseline, prompt: [{ type: 'paragraph', text: withoutEfficiency }, baseline.prompt[1]] }, review.cases[0]));
});

test('2010秋旧午前問27は査読していない条件を拒む', () => {
  for (const values of [[], [-1], [4], [0.5], [NaN], [Infinity], [0, 1]])
    assert.throws(() => definition.build(values), /PARAMETER_CONSTRAINT/);
});
