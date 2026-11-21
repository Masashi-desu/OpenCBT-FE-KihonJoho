import assert from 'node:assert/strict';
import test from 'node:test';
import type { Block } from '../../../src/core/types';
import { legacy2011AutumnAm56 as definition } from '../../../src/core/generators/legacy-2011-autumn-am-56';
import review from '../../fixtures/legacy-2011-autumn-am-56-reviewed.json';

const labels = 'アイウエ';

function paragraph(block: Block) {
  assert.equal(block.type, 'paragraph');
  return block.text;
}

test('2011-autumnの問56は全6入力で原問順の四肢と正答が独立査読に一致する', () => {
  assert.equal(definition.source, review.source);
  assert.equal(definition.sourceAnswer, review.officialAnswer);
  assert.deepEqual(definition.reference, [0]);
  assert.deepEqual(definition.fields.map(({ minimum, maximum }) => [minimum, maximum]), [[0, 5]]);
  const prompts = new Set<string>();
  for (const [contextIndex, scenario] of review.contexts.entries()) {
    for (const [targetIndex, target] of review.targets.entries()) {
      const values = [contextIndex * review.targets.length + targetIndex];
      const body = definition.build(values);
      assert.deepEqual(definition.build(values), body);
      assert.equal(body.prompt.length, 1);
      const shown = paragraph(body.prompt[0]);
      assert.ok(shown.startsWith(scenario.context));
      assert.ok(shown.includes(target.target + 'サービスデスク'));
      prompts.add(shown);
      assert.equal(body.choices.length, 4);
      const matches = body.choices.map((blocks, index) => {
        assert.equal(blocks.length, 1);
        const text = paragraph(blocks[0]);
        const role = scenario.markers.flatMap((markers, markerIndex) =>
          markers.every(marker => text.includes(marker)) ? [markerIndex] : []);
        assert.deepEqual(role, [index]);
        return review.roles[role[0]] === target.role;
      });
      assert.deepEqual(matches, target.truths);
      assert.equal(matches[3], false);
      assert.equal(matches.filter(Boolean).length, 1);
      const correct = matches.indexOf(true);
      assert.equal(body.correctIndex, correct);
      if (values[0] === 0) assert.equal(labels[correct], review.officialAnswer);
      assert.ok(body.explanation.startsWith(`正解は${labels[correct]}。`));
      for (const marker of review.explanationMarkers) assert.ok(body.explanation.includes(marker));
    }
  }
  assert.equal(prompts.size, 6);
});

test('2011-autumnの問56は入力数違い・非整数・範囲外を拒否する', () => {
  for (const input of [[], [0, 1], [-1], [6], [0.5], [Infinity], [NaN]])
    assert.throws(() => definition.build(input), /PARAMETER_CONSTRAINT/);
});
