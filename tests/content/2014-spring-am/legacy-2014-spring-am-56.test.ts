import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2014SpringAm56Definition as definition } from '../../../src/core/generators/legacy-2014-spring-am-56';
import type { Block } from '../../../src/core/types';
import { spring2014KnownErrorReview as review } from '../../fixtures/legacy-2014-spring-am-56-review';

function text(blocks: readonly Block[]) {
  assert.equal(blocks.length, 1);
  const [block] = blocks;
  assert.equal(block.type, 'paragraph');
  return block.text;
}

function verify(body: ReturnType<typeof definition.build>, evidence: typeof review.cases[number]) {
  const prompt = text(body.prompt);
  const targetName = /^ITサービスマネジメントで「(.+)」に当たる説明はどれか。$/.exec(prompt)?.[1];
  assert.equal(targetName, evidence.target);
  const labels = body.choices.map(choice => review.choices
    .filter(role => role.evidence.every(rule => rule.test(text(choice)))).map(role => role.role));
  assert.deepEqual(labels, review.choices.map(choice => [choice.role]));
  const targetIndex = review.cases.findIndex(row => row.target === targetName);
  const truth = labels.map(label => label[0] === review.choices[targetIndex].role);
  assert.deepEqual(truth, evidence.truth);
  assert.equal(truth.filter(Boolean).length, 1);
  assert.equal(body.correctIndex, truth.indexOf(true));
  assert.equal(body.answerParts, undefined);
  assert.ok(body.explanation.startsWith(evidence.target));
  for (const [index, role] of review.choices.entries()) {
    const explanation = body.explanation.split('\n').find(line => line.startsWith(review.cases[index].target + '：'));
    assert.ok(explanation);
    assert.match(explanation, role.rationale);
  }
  return prompt;
}

test('2014春旧午前問56は既知の誤りの条件と公式正答を維持する', () => {
  assert.equal(definition.source, review.source);
  assert.deepEqual(definition.reference, [0]);
  assert.equal(definition.sourceAnswer, review.officialAnswer);
  const baseline = definition.build(definition.reference);
  verify(baseline, review.cases[0]);
  assert.equal('アイウエ'[baseline.correctIndex!], review.officialAnswer);
});

test('2014春旧午前問56はすべての設問と四肢を照合し、ANDへの誤変更を拒む', () => {
  assert.deepEqual(definition.fields, [{ name: 'caseIndex', minimum: 0, maximum: 3 }]);
  assert.equal(new Set(review.cases.map((evidence, index) => verify(definition.build([index]), evidence))).size, 4);
  const baseline = definition.build([0]);
  assert.throws(() => verify({
    ...baseline,
    choices: [
      [{ type: 'paragraph', text: text(baseline.choices[0]).replace('問題か、', '問題であり、かつ、') }],
      ...baseline.choices.slice(1),
    ],
  }, review.cases[0]));
  assert.throws(() => verify({
    ...baseline,
    explanation: baseline.explanation.replace('両方そろうまで待つ必要はない', '両方そろう必要がある'),
  }, review.cases[0]));
  assert.throws(() => verify({ ...baseline, correctIndex: 1 }, review.cases[0]));
});

test('2014春旧午前問56は査読していない条件を拒む', () => {
  for (const values of [[], [-1], [4], [0.5], [NaN], [Infinity], [0, 1]])
    assert.throws(() => definition.build(values), /PARAMETER_CONSTRAINT/);
});
