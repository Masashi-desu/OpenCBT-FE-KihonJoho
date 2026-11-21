import assert from 'node:assert/strict';
import test from 'node:test';
import type { Block } from '../../../src/core/types';
import { legacy2017SpringAm55 } from '../../../src/core/generators/legacy-2017-spring-am-55';
import { legacy2017SpringAm66 } from '../../../src/core/generators/legacy-2017-spring-am-66';
import review from '../../fixtures/legacy-2017-spring-am-55-66-reviewed.json';

const labels = 'アイウエ';

function paragraph(block: Block) {
  assert.equal(block.type, 'paragraph');
  return block.text;
}

for (const [number, definition] of [[55, legacy2017SpringAm55], [66, legacy2017SpringAm66]] as const) {
  test(`2017春午前問${number}の基準と全8入力の本文・四肢・解説・真偽が独立査読と一致する`, () => {
    const facts = review[number];
    assert.equal(definition.source, facts.source);
    assert.equal(definition.sourceAnswer, facts.officialAnswer);
    assert.deepEqual(definition.reference, [0]);
    assert.deepEqual(definition.fields.map(({ minimum, maximum }) => [minimum, maximum]), [[0, 7]]);
    const seen = new Set<string>();

    for (const [scenarioIndex, scenario] of facts.scenarios.entries()) {
      for (const [targetIndex, target] of facts.targets.entries()) {
        const input = [scenarioIndex * facts.targets.length + targetIndex];
        const body = definition.build(input);
        assert.deepEqual(definition.build(input), body);
        assert.equal(body.prompt.length, 1);
        assert.equal(body.choices.length, 4);
        const stem = paragraph(body.prompt[0]);
        assert.ok(stem.startsWith(scenario.name));
        if (number === 55) {
          assert.ok(stem.includes('サービスマネジメントシステム（SMS）'));
          assert.ok(stem.endsWith(`「${target}」に当たるものはどれか。`));
          assert.ok(body.explanation.includes('Service Management System'));
        } else {
          const processList = /について，(.+)の各プロセス/u.exec(stem);
          assert.ok(processList);
          assert.deepEqual(processList[1].split(/，|及び/u), review[66].processes);
          assert.ok(stem.endsWith(`${target}プロセスで行う活動として適切なものはどれか。`));
        }
        seen.add(stem);

        const truth = body.choices.map((blocks, i) => {
          assert.equal(blocks.length, 1);
          const text = paragraph(blocks[0]);
          const identified = scenario.markers.findIndex(markers => markers.every(marker => text.includes(marker)));
          assert.equal(identified, i);
          return facts.roles[identified] === target;
        });
        assert.deepEqual(truth, facts.truths[targetIndex]);
        assert.equal(truth.filter(Boolean).length, 1);
        assert.equal(body.correctIndex, truth.indexOf(true));
        if (input[0] === 0) assert.equal(labels[truth.indexOf(true)], facts.officialAnswer);
        assert.ok(body.explanation.startsWith(`正解は${labels[truth.indexOf(true)]}。${scenario.name}`));
        for (const role of facts.roles) assert.ok(body.explanation.includes(role));
      }
    }
    assert.equal(seen.size, 8);
  });
}

test('2017春午前問55・66の入力域は不正な値を拒否する', () => {
  for (const definition of [legacy2017SpringAm55, legacy2017SpringAm66]) {
    for (const input of [[], [-1], [8], [0.5], [NaN], [Infinity], [0, 1]])
      assert.throws(() => definition.build(input), /PARAMETER_CONSTRAINT/);
  }
});
