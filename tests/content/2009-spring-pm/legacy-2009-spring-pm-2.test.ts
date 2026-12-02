import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Block } from '../../../src/core/types';
import { legacy2009SpringPm2Definition as definition, spring2009Pm2TableFigures } from '../../../src/core/generators/legacy-2009-spring-pm-2';
import { Legacy2009SpringPm2Table } from '../../../src/ui/Legacy2009SpringPm2Table';
import { spring2009Pm2IndependentReview as review } from '../../fixtures/legacy-2009-spring-pm-2-review';

function paragraphChoices(body: ReturnType<typeof definition.build>, ids: readonly string[]) {
  return ids.map(id => {
    const blocks = body.choices[Number(id.split('-').at(-1)) - 1];
    assert.equal(blocks.length, 1);
    assert.equal(blocks[0].type, 'paragraph');
    return blocks[0].text;
  });
}

function oneMatch(options: readonly string[], predicates: readonly (readonly RegExp[])[]) {
  const counts = options.map(option => predicates
    .flatMap((terms, index) => terms.every(term => term.test(option)) ? [index] : []));
  assert.deepEqual(counts, predicates.map((_, index) => [index]));
}

function answerLabels(body: ReturnType<typeof definition.build>) {
  assert(body.answerParts && body.partAnswers);
  assert.deepEqual(body.answerParts.map(part => part.label), review.fields);
  assert.deepEqual(body.answerParts.map(part => part.choiceIds.length), review.bankSizes);
  assert.deepEqual(body.answerParts[0].choiceIds, body.answerParts[4].choiceIds);
  assert.equal(body.choices.length, 17);
  const independentBanks = body.answerParts.slice(0, 4).flatMap(part => part.choiceIds);
  assert.equal(new Set(independentBanks).size, 17);
  assert.equal(body.partAnswers.length, 5);
  return body.partAnswers.map((answer, index) => {
    assert.equal(answer.kind, 'choice');
    assert.equal(answer.partId, body.answerParts![index].id);
    const labels = body.answerParts![index].choiceIds;
    const i = labels.indexOf(answer.choiceId);
    assert(i >= 0);
    return 'アイウエオ'[i];
  });
}

type Inputs = typeof review.variants[number];
function predicate(condition: string, value: number, limit: number) {
  return condition === '>' ? value > limit : value < limit;
}

function examineCode(code: string, inputs: Inputs, grid: number[][], expectedOnce: boolean, expectedWriteback: boolean) {
  const lines = code.split('\n');
  assert.equal(lines.shift(), inputs.grouping === 'row' ? '■ row: 1, row ≤ 行数, 1' : '■ col: 1, col ≤ 列数, 1');
  const takeLimitLine = (indent: string) => {
    const line = lines.shift();
    const assignment = /^([│ ]+)limit ← 基準値\((row|col)\) ＋ (\d+)$/.exec(line ?? '');
    assert.ok(assignment);
    assert.equal(assignment[1], indent);
    assert.equal(assignment[2], inputs.grouping);
    assert.equal(Number(assignment[3]), inputs.newThreshold);
  };
  const once = lines[0]?.startsWith('│ limit ←');
  assert.equal(once, expectedOnce);
  if (once) takeLimitLine('│ ');
  assert.equal(lines.shift(), inputs.grouping === 'row' ? '│ ■ col: 1, col ≤ 列数, 1' : '│ ■ row: 1, row ≤ 行数, 1');
  if (!once) takeLimitLine('│ │ ');
  const writeback = lines[0] !== '│ │ temp ← Data[row, col]';
  if (!writeback) lines.shift();
  assert.equal(writeback, expectedWriteback);
  const condition = /^│ │ ▲ (Data\[row, col\]|temp) ([<>]) limit$/.exec(lines.shift() ?? '');
  assert.ok(condition);
  assert.equal(condition[2], inputs.relation);
  const target = writeback ? 'Data[row, col]' : 'temp';
  assert.equal(condition[1], target);
  assert.deepEqual(lines, [`│ │ │ ${target} ← limit`, '│ │ ▼', '│ ■', '■']);

  let calls = 0;
  const result = structuredClone(grid);
  const samples = inputs.grouping === 'row' ? grid : grid[0];
  for (const [group] of samples.entries()) {
    const peers = inputs.grouping === 'row' ? grid[group] : grid;
    const threshold = 3 * (group + 1) + inputs.newThreshold;
    calls += once ? 1 : peers.length;
    for (const [item] of peers.entries()) {
      const [r, c] = inputs.grouping === 'row' ? [group, item] : [item, group];
      if (writeback && predicate(condition[2], grid[r][c], threshold)) result[r][c] = threshold;
    }
  }
  return { result, calls };
}

function observedCode(blocks: Block[][], id: string) {
  const choice = blocks[Number(id.split('-').at(-1)) - 1];
  assert.equal(choice.length, 1);
  assert.equal(choice[0].type, 'code');
  assert.equal(choice[0].language, 'pseudocode');
  return choice[0].text;
}

test('2009春旧午後問2は当時の6特性・副特性と公式の5欄・4解答群を維持する', () => {
  assert.equal(definition.source, '2009h21h-fe-pm-2');
  assert.deepEqual(definition.reference, [0]);
  assert.equal(definition.sourceAnswer, 'a=ウ・b=イ・c=ウ・d=イ・e=ア');
  const baseline = definition.build(definition.reference);
  assert.deepEqual(answerLabels(baseline), review.keys);
  const table1 = baseline.prompt.find(block => block.type === 'table');
  assert.ok(table1);
  assert.equal(table1.columns.length, 3);
  assert.deepEqual(table1.rows.map(([name, premise, subtypes]) => {
    assert(premise.length > 15);
    return [name, subtypes.split('、').sort()];
  }), review.taxonomy.map(([name, subtypes]) => [name, [...subtypes].sort()]));
  assert(baseline.prompt.every(block => block.type !== 'image'));
  assert.deepEqual(definition.fixedReferenceAssetIds, ['asset-ipa-2009h21h-fe-pm-p003', 'asset-ipa-2009h21h-fe-pm-p004']);
});

test('2009春旧午後問2は全4条件と全5欄の意味を独立検証する', () => {
  const displayed = new Set<string>();
  for (const [index, expected] of review.variants.entries()) {
    const body = definition.build([index]);
    assert.deepEqual(answerLabels(body), review.keys);
    assert(body.prompt.some(block => block.type === 'paragraph' && /表1の社内での確認事項と表2のコード例は、この教材用に編集した/.test(block.text)));
    const [a, b, c, d] = body.answerParts!;
    const table2 = body.prompt.find(block => block.type === 'diagram');
    assert(table2?.scene.kind === 'source_figure');
    assert.equal(table2.scene.profile, spring2009Pm2TableFigures[0].profile);
    assert.deepEqual(table2.scene.values, [index]);
    assert.equal(table2.alt, spring2009Pm2TableFigures[0].alt([index]));
    for (const tag of review.fields) assert(table2.alt.includes(`［${tag}］`));
    assert.match(table2.alt, /▲ samples > 0\n│ mean ← sum ÷ samples\n├─\n│ mean ← 0\n▼/);
    const outerEnd = expected.grouping === 'row' ? '行数' : '列数';
    const invariant = `基準値(${expected.grouping}) ＋ ${expected.newThreshold}`;
    assert(table2.alt.includes(`■ ${expected.grouping}: 1, ${expected.grouping} ≤ ${outerEnd}, 1`));
    assert(table2.alt.includes(`▲ Data[row, col] ${expected.relation} ${invariant}\n│ │ │ Data[row, col] ← ${invariant}`));
    assert.match(table2.alt, /引数だけで決まり、他の状態は変えない/);
    assert.match(table2.alt, /範囲外や返却済み.*範囲・状態検査を行っていない/);
    assert.match(table2.alt, /同じ処理を複数機種.*［d］/);
    assert.match(table2.alt, new RegExp(`${expected.width}ビット整数型:.*\\n${expected.width}ビット整数型の関数`));
    assert.match(body.explanation, /異常停止.*成熟性/);
    assert.match(body.explanation, /一時変数.*配列の内容は変わらない/);
    assert.match(body.explanation, /後で読み出される.*位置が離れる/);
    assert.match(body.explanation, /関数の戻り値の整数幅/);
    assert.match(body.explanation, /機種を替えても.*環境適応性/);

    assert.deepEqual(paragraphChoices(body, a.choiceIds), review.qualityRoles);
    oneMatch(paragraphChoices(body, c.choiceIds), review.memoryRoles);
    oneMatch(paragraphChoices(body, d.choiceIds), review.widthRoles);

    // The rectangle exercises both axes and contains changed, unchanged and
    // equal-to-threshold elements in the unions of the four conditions.
    const rectangle = [[0, 5, 13], [20, 4, 7]];
    const expectedGrid = rectangle.map((row, r) => row.map((value, c) => {
      const argument = expected.grouping === 'row' ? r + 1 : c + 1;
      const threshold = 3 * argument + expected.newThreshold;
      return expected.relation === '>' ? Math.min(value, threshold) : Math.max(value, threshold);
    }));
    assert.notDeepEqual(expectedGrid, rectangle);
    const competing = b.choiceIds.map(id => observedCode(body.choices, id));
    const outcomes = competing.map((code, i) => examineCode(code, expected, rectangle, i % 2 === 1, i < 2));
    assert.deepEqual(outcomes.map(outcome => outcome.result), [expectedGrid, expectedGrid, rectangle, rectangle]);
    const optimalCalls = expected.grouping === 'row' ? rectangle.length : rectangle[0].length;
    assert.deepEqual(outcomes.map(outcome => outcome.calls), [6, optimalCalls, 6, optimalCalls]);
    assert.throws(() => examineCode(competing[1].replace('Data[row, col] ← limit', 'temp ← limit'), expected, rectangle, true, true));
    // A single cell is also supported. Optimization is selected across
    // admissible inputs with longer inner loops, not by a timing tie here.
    const oneCell = [[100]];
    const fallback = examineCode(competing[0], expected, oneCell, false, true);
    const optimized = examineCode(competing[1], expected, oneCell, true, true);
    assert.deepEqual(optimized, fallback);
    displayed.add(table2.alt + competing[1]);
  }
  assert.equal(displayed.size, review.variants.length);
});

test('2009春旧午後問2の表2をコードの字下げ・5空欄と共に描画し、入力境界を守る', () => {
  for (const [index] of review.variants.entries()) {
    const markup = renderToStaticMarkup(React.createElement(Legacy2009SpringPm2Table, { values: [index], caption: '表2' }));
    assert.match(markup, /<table>.*<caption>表2<\/caption>/);
    for (const tag of review.fields) assert(markup.includes(`［${tag}］`));
    const pre = [...markup.matchAll(/<pre><code>([\s\S]*?)<\/code><\/pre>/g)];
    assert.equal(pre.length, 7);
    assert.match(pre[1][1], /\n│ mean ← sum ÷ samples\n├─\n│ mean ← 0/);
    assert.match(pre[2][1], /\n│ ■ (?:row|col).*\n│ │ ▲ .*\n│ │ │ Data\[row, col\] ←/);
    assert.doesNotMatch(markup, /<img|>undefined</);
  }
  for (const values of [[], [-1], [4], [0.5], [NaN], [0, 1]]) {
    assert.throws(() => definition.build(values), /PARAMETER_CONSTRAINT/);
    assert.throws(() => spring2009Pm2TableFigures[0].validate(values), /PARAMETER_CONSTRAINT/);
  }
});
