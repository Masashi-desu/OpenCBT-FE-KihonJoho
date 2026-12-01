import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2007AutumnAm49Definition as progress } from '../../../src/core/generators/legacy-2007-autumn-am-49';
import official from '../../fixtures/legacy-2007-autumn-am-official-answers.json';
import type { Block } from '../../../src/core/types';

function paragraph(blocks: Block[]) {
  assert.equal(blocks.length, 1);
  const [block] = blocks;
  assert(block.type === 'paragraph');
  return block.text;
}

test('2007秋午前問49の固定版は紙面の配分・順番・公式鍵と、教材による補足を保持する', () => {
  const row = official.records.find(record => record.number === 49);
  assert(row && row.physicalPage === 22 && row.officialKey === 'ウ');
  const body = progress.build(progress.reference);
  const grid = body.prompt.find(block => block.type === 'table');
  assert(grid?.type === 'table');
  assert.deepEqual(grid.columns, ['基本設計', '詳細設計', 'プログラム設計', 'プログラミング', 'テスト']);
  assert.deepEqual(grid.rows, [['0.08', '0.16', '0.20', '0.25', '0.31']]);
  assert.deepEqual(body.choices.map(paragraph), ['40', '44', '54', '59']);
  assert.equal(body.correctIndex, 2);
  assert.equal(progress.sourceAnswer, row.officialKey);
  assert(body.prompt.some(block => block.type === 'paragraph' && block.text.includes('1,200本')));
  assert(body.prompt.some(block => block.type === 'paragraph' && /教材で補った.*予定工数は等しく.*完成した時点/.test(block.text)));
});

test('全8条件の画面上の数量から各プログラムへ工数を配賦し、進捗度と残数を取り違えた肢を独立計算する', () => {
  const prompts = new Set<string>();
  const correctPositions = new Set<number>();
  for (let input = 0; input < 8; input++) {
    const body = progress.build([input]);
    const stem = body.prompt[0], grid = body.prompt.find(block => block.type === 'table');
    assert(stem.type === 'paragraph' && grid?.type === 'table');
    const counts = stem.text.match(/([\d,]+)本のうち([\d,]+)本/);
    assert(counts);
    const [total, finished] = counts.slice(1).map(n => Number(n.replaceAll(',', '')));
    const shares = grid.rows[0].map(value => Math.round(Number(value) * 100));
    assert.equal(shares.reduce((sum, value) => sum + value, 0), 100);
    // 全体を300,000人時として1本ずつ予算を割り当て、完成した本だけを集計する。
    const budget = 300000;
    const programmingHoursPerUnit = budget * shares[3] / (100 * total);
    const prior = budget * (100 - shares[3] - shares[4]) / 100;
    let earned = prior, remainingProgramHours = 0;
    for (let unit = 0; unit < total; unit++) {
      if (unit < finished) earned += programmingHoursPerUnit;
      else remainingProgramHours += programmingHoursPerUnit;
    }
    const answer = earned * 100 / budget;
    const alternatives = [finished * 100 / total, prior * 100 / budget,
      (prior + remainingProgramHours) * 100 / budget];
    const options = body.choices.map(blocks => Number(paragraph(blocks)));
    assert.deepEqual(options, [answer, ...alternatives].sort((a, b) => a - b));
    assert.equal(new Set(options).size, 4);
    assert.equal(options[body.correctIndex!], answer);
    assert(body.explanation.includes('＝' + answer + '％'));
    prompts.add(JSON.stringify(body.prompt));
    correctPositions.add(body.correctIndex!);
  }
  assert.equal(prompts.size, 8);
  assert(correctPositions.size > 1);
});

test('2007秋午前問49は入力個数・整数・範囲を確認する', () => {
  for (const invalid of [[], [0, 1], [-1], [8], [1.5], [Number.NaN]]) {
    assert.throws(() => progress.build(invalid));
  }
});
