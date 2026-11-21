import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DataError } from '../../../src/core/errors';
import { legacy2009AutumnAm56Definition as definition } from '../../../src/core/generators/legacy-2009-autumn-am-56';
import official from '../../fixtures/legacy-2009-autumn-am-official-answers.json';
import review from '../../fixtures/legacy-2009-autumn-am-56-review.json';

test('2009年秋期旧午前問56は公式の原冊子と正答の対応を維持する', () => {
  const record = official.records.find(row => row.number === review.number);
  assert(record);
  assert.equal(official.collectionId, review.collectionId);
  assert.equal(official.questionPaperSHA256, review.questionPaperSHA256);
  assert.equal(official.answerPaperSHA256, review.answerPaperSHA256);
  assert.equal(record.source, definition.source);
  assert.equal(record.physicalPage, review.physicalPage);
  assert.equal(record.officialArea, review.officialArea);
  assert.equal(record.officialKey, review.officialKey);
  assert.equal(record.officialKey, definition.sourceAnswer);
  const original = definition.build(definition.reference);
  assert.equal('アイウエ'[original.correctIndex ?? -1], record.officialKey);
});

test('2009年秋期旧午前問56の全入力で表の構造・空欄・全選択肢・正答が成立する', () => {
  assert.equal(definition.answerVariation, 'fixed');
  assert.equal(definition.fields.length, 1);
  assert.equal(definition.fields[0].minimum, 0);
  assert.equal(definition.fields[0].maximum, review.cases.length - 1);
  const distinctCases = new Set<string>();

  for (const [index, evidence] of review.cases.entries()) {
    const body = definition.build([index]);
    assert.deepEqual(definition.build([index]), body);
    const [stem, summary] = body.prompt;
    assert.equal(body.prompt.length, 2);
    assert(stem.type === 'paragraph');
    assert(stem.text.includes('ITIL v2') && stem.text.includes('サービスサポート'));
    assert(stem.text.includes('5プロセスと1機能') && stem.text.includes('名称欄の a に入るプロセス'));
    assert(summary.type === 'table');
    assert.deepEqual(summary.columns, review.columns);
    assert.deepEqual(summary.rows.map(row => row.length), Array(review.rows.length).fill(3));
    assert.deepEqual(summary.rows.map(([category, label]) => [category, label]),
      review.rows.map(({ category, label }) => [category, label]));
    assert.equal(summary.rows.flat().filter(cell => cell === review.blank.name).length, 1);
    assert.equal(summary.rows[review.blank.row][review.blank.column], review.blank.name);
    for (const [rowIndex, row] of review.rows.entries()) {
      assert(row.meaning.every(token => summary.rows[rowIndex][2].includes(token)), row.label);
    }
    const overview = summary.rows[review.blank.row][2];
    assert(Object.values(evidence).every(tokens => tokens.every(token => overview.includes(token))));
    assert(!summary.rows.flat().some(cell => cell.includes('問題管理')));
    distinctCases.add(overview);

    const options = body.choices.map(blocks => {
      assert.equal(blocks.length, 1);
      const [option] = blocks;
      assert(option.type === 'paragraph');
      return option.text;
    });
    assert.deepEqual(options, review.choiceRoles.map(({ name }) => name));
    const answers = options.filter(name =>
      review.choiceRoles.some(choice => name === choice.name && choice.group === 'service-support'));
    assert.equal(answers.length, 1);
    assert.equal(body.correctIndex, options.indexOf(answers[0]));
    assert(body.explanation.includes(answers[0]));
    assert(review.choiceRoles.every(({ name }) => body.explanation.includes(name)));
    assert.equal(body.answerParts, undefined);
  }
  assert.equal(distinctCases.size, review.cases.length);
});

test('2009年秋期旧午前問56は入力域外を拒否する', () => {
  for (const values of [[], [0, 0], [-1], [review.cases.length], [1.5], [NaN], [Infinity]]) {
    assert.throws(() => definition.build(values), (error: unknown) =>
      error instanceof DataError && error.code === 'PARAMETER_CONSTRAINT');
  }
});
