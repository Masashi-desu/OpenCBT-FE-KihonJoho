import assert from 'node:assert/strict';
import test from 'node:test';
import type { Block } from '../../../src/core/types';
import { legacy2017AutumnAm55 as definition } from '../../../src/core/generators/legacy-2017-autumn-am-55';
import review from '../../fixtures/legacy-2017-autumn-am-55-reviewed.json';

const labels = 'アイウエ';

function paragraph(block: Block) {
  assert.equal(block.type, 'paragraph');
  return block.text;
}

test('2017秋午前問55は約束を取り決める主体と顧客を保ち、全8例の四肢と正答が独立査読に一致する', () => {
  assert.equal(definition.source, review.source);
  assert.equal(definition.sourceAnswer, review.officialAnswer);
  assert.deepEqual(definition.reference, [0]);
  assert.deepEqual(definition.fields.map(({ minimum, maximum }) => [minimum, maximum]), [[0, 7]]);
  const prompts = new Set<string>();
  for (const [scenarioIndex, scenario] of review.scenarios.entries()) {
    for (const [targetIndex, target] of review.targets.entries()) {
      const values = [scenarioIndex * review.targets.length + targetIndex];
      const body = definition.build(values);
      assert.deepEqual(definition.build(values), body);
      assert.equal(body.prompt.length, 1);
      assert.equal(body.choices.length, 4);
      const stem = paragraph(body.prompt[0]);
      assert.ok(stem.startsWith(`${scenario.provider}が${scenario.customer}に${scenario.service}を提供する。`));
      assert.ok(stem.endsWith(`サービス提供者が行う作業のうち，${target.process}の要求事項に当たるものはどれか。`));
      prompts.add(stem);

      const matches = body.choices.map((blocks, index) => {
        assert.equal(blocks.length, 1);
        const text = paragraph(blocks[0]);
        const identified = scenario.markers.findIndex(markers => markers.every(marker => text.includes(marker)));
        assert.equal(identified, index);
        return review.roles[identified].process === target.process;
      });
      assert.deepEqual(matches, target.truths);
      assert.equal(matches.filter(Boolean).length, 1);
      assert.equal(body.correctIndex, matches.indexOf(true));
      if (values[0] === 0) assert.equal(labels[matches.indexOf(true)], review.officialAnswer);
      assert.ok(body.explanation.startsWith(`正解は${labels[matches.indexOf(true)]}。`));
      for (const term of review.requiredScopeNote) assert.ok(body.explanation.includes(term));
      for (const role of review.roles) assert.ok(body.explanation.includes(role.process));
    }
  }
  assert.equal(prompts.size, 8);
});

test('2017秋午前問55は個数違い、非整数、境界外の入力値を拒否する', () => {
  for (const input of [[], [0, 1], [-1], [8], [0.5], [Infinity], [NaN]])
    assert.throws(() => definition.build(input), /PARAMETER_CONSTRAINT/);
});
