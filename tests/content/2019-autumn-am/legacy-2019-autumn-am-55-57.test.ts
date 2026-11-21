import assert from 'node:assert/strict';
import test from 'node:test';
import type { Block } from '../../../src/core/types';
import { legacy2019AutumnAm55 } from '../../../src/core/generators/legacy-2019-autumn-am-55';
import { legacy2019AutumnAm57 } from '../../../src/core/generators/legacy-2019-autumn-am-57';
import review from '../../fixtures/legacy-2019-autumn-am-55-57-reviewed.json';

const labels = 'アイウエ';

function paragraph(block: Block) {
  assert.equal(block.type, 'paragraph');
  return block.text;
}

test('2019秋午前問55は原問順で四つの行為を維持し、2サービス・4段階の真偽と正答が独立査読と一致する', () => {
  const definition = legacy2019AutumnAm55;
  const facts = review[55];
  assert.equal(definition.source, facts.source);
  assert.deepEqual(definition.reference, [0]);
  assert.equal(definition.sourceAnswer, facts.officialKey);
  assert.deepEqual(definition.fields.map(({ minimum, maximum }) => [minimum, maximum]), [[0, 7]]);
  const prompts = new Set<string>();

  for (const [value, stage] of facts.expectedStages.entries()) {
    const body = definition.build([value]);
    assert.deepEqual(definition.build([value]), body);
    assert.equal(body.prompt.length, 1);
    assert.equal(body.choices.length, 4);
    const shown = paragraph(body.prompt[0]);
    const service = facts.serviceCases.find(candidate => shown.includes(candidate.service));
    assert.ok(service);
    assert.match(shown, /サービスマネジメントシステムにPDCAを適用/);
    assert.ok(shown.endsWith(`${stage}に当たるものはどれか。`));
    prompts.add(shown);

    const matches = body.choices.map((blocks, index) => {
      assert.equal(blocks.length, 1);
      const text = paragraph(blocks[0]);
      const role = service.choices.find(choice => choice.markers.every(marker => text.includes(marker)));
      assert.ok(role);
      assert.equal(role.stage, service.choices[index].stage);
      return role.stage === stage;
    });
    assert.deepEqual(matches, facts.truthByStage[stage as keyof typeof facts.truthByStage]);
    assert.equal(matches.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, matches.indexOf(true));
    if (value === 0) assert.equal(labels[matches.indexOf(true)], facts.officialKey);
    assert.ok(body.explanation.startsWith(`正解は${labels[matches.indexOf(true)]}。`));
    assert.match(body.explanation, /Do（実行）。.*Act（処置）。.*Plan（計画）。.*Check（点検）/);
  }
  assert.equal(prompts.size, 8);
});

test('2019秋午前問57は発生を起点に三種の復旧到達点を並べ、全入力で計画上の目標復旧時間を問う', () => {
  const definition = legacy2019AutumnAm57;
  const facts = review[57];
  assert.equal(definition.source, facts.source);
  assert.deepEqual(definition.reference, [0]);
  assert.equal(definition.sourceAnswer, facts.officialKey);
  assert.equal(definition.answerVariation, 'fixed');
  assert.deepEqual(definition.fields.map(({ minimum, maximum }) => [minimum, maximum]), [[0, 3]]);
  const prompts = new Set<string>();

  for (const [value, scenario] of facts.contexts.entries()) {
    const body = definition.build([value]);
    const [stem, milestones] = body.prompt;
    assert.equal(body.prompt.length, 2);
    assert.deepEqual(definition.build([value]), body);
    const question = paragraph(stem);
    assert.match(question, /事業継続計画/);
    assert.match(question, /次のいずれかを達成するまでの時間/);
    assert.match(question, /あらかじめ定める|この計画で定める/);
    assert.ok(question.includes(scenario.origin));
    assert.equal(milestones.type, 'list');
    assert.equal(milestones.ordered, true);
    assert.equal(milestones.items.length, 3);
    for (const [index, marker] of scenario.milestones.entries()) assert.ok(milestones.items[index].includes(marker));
    prompts.add(JSON.stringify(body.prompt));

    const options = body.choices.map(blocks => {
      assert.equal(blocks.length, 1);
      return paragraph(blocks[0]);
    });
    assert.deepEqual(options, facts.choices.map(choice => choice.term));
    const matches = facts.choices.map(choice =>
      choice.origin === 'インシデント発生' && choice.quantity === '計画上の所要時間');
    assert.deepEqual(matches, facts.choices.map(choice => choice.matches));
    assert.equal(matches.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, matches.indexOf(true));
    assert.equal(labels[matches.indexOf(true)], facts.officialKey);
    assert.match(body.explanation, /事象の発生を起点.*計画上の目標時間/);
    assert.match(body.explanation, /MTBF.*稼働時間を平均.*MTTR.*実績から求める平均.*RPO.*いつの状態まで戻すか/);
  }
  assert.equal(prompts.size, 4);
});

test('2019秋午前問55・57は入力数、境界外の値、非整数を拒否する', () => {
  for (const definition of [legacy2019AutumnAm55, legacy2019AutumnAm57]) {
    const afterLast = definition.fields[0].maximum + 1;
    for (const invalid of [[], [-1], [afterLast], [0.5], [Infinity], [NaN], [0, 1]])
      assert.throws(() => definition.build(invalid), /PARAMETER_CONSTRAINT/);
  }
});
