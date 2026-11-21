import assert from 'node:assert/strict';
import test from 'node:test';
import type { Block } from '../../../src/core/types';
import { legacy2015SpringAm66 as definition } from '../../../src/core/generators/legacy-2015-spring-am-66';
import review from '../../fixtures/legacy-2015-spring-am-66-reviewed.json';

const labels = 'アイウエ';

function paragraph(block: Block) {
  assert.equal(block.type, 'paragraph');
  return block.text;
}

test('2015春午前問66の基準と全8入力で当時の版・定義対象・原問の四肢・正答を照合する', () => {
  assert.equal(definition.source, review.source);
  assert.deepEqual(definition.reference, [0]);
  assert.equal(definition.sourceAnswer, review.officialAnswer);
  assert.deepEqual(definition.fields.map(({ minimum, maximum }) => [minimum, maximum]), [[0, 7]]);
  const prompts = new Set<string>();
  for (const [scenarioIndex, scenario] of review.scenarios.entries()) {
    for (const [targetIndex, target] of review.targets.entries()) {
      const values = [scenarioIndex * review.targets.length + targetIndex];
      const body = definition.build(values);
      assert.deepEqual(definition.build(values), body);
      assert.equal(body.prompt.length, 1);
      assert.equal(body.choices.length, 4);
      const shown = paragraph(body.prompt[0]);
      assert.ok(shown.startsWith(scenario.name));
      assert.ok(shown.endsWith(`${review.edition}に基づき，${target.phrase}定義するものはどれか。`));
      prompts.add(shown);
      const truths = body.choices.map((blocks, index) => {
        assert.equal(blocks.length, 1);
        const option = paragraph(blocks[0]);
        const matches = scenario.choiceMarkers.flatMap((markers, markerIndex) =>
          markers.every(marker => option.includes(marker)) ? [markerIndex] : []);
        assert.deepEqual(matches, [index]);
        return review.roles[matches[0]] === target.role;
      });
      assert.deepEqual(truths, target.truths);
      const correct = truths.indexOf(true);
      assert.equal(truths.filter(Boolean).length, 1);
      assert.equal(body.correctIndex, correct);
      if (values[0] === 0) assert.equal(labels[correct], review.officialAnswer);
      assert.ok(body.explanation.startsWith(`正解は${labels[correct]}。`));
      for (const marker of review.explanationMarkers) assert.ok(body.explanation.includes(marker));
    }
  }
  assert.equal(prompts.size, 8);
});

test('2015春午前問66は個数違い・非整数・上限外の入力を拒否する', () => {
  for (const input of [[], [0, 1], [-1], [8], [0.5], [Infinity], [NaN]])
    assert.throws(() => definition.build(input), /PARAMETER_CONSTRAINT/);
});
