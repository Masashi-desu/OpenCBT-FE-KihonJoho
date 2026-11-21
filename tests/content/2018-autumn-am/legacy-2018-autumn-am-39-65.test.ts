import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DataError } from '../../../src/core/errors';
import { legacy2018AutumnAm39Definition as properties } from '../../../src/core/generators/legacy-2018-autumn-am-39';
import { legacy2018AutumnAm65Definition as requirements } from '../../../src/core/generators/legacy-2018-autumn-am-65';
import type { Block } from '../../../src/core/types';
import { readDistributionBundle } from '../../../scripts/distribution-files';
import { AnswerChoices } from '../../../src/ui/AnswerChoices';
import { legacy2018PaperReview } from '../../fixtures/legacy-2018-review';
import review from '../../fixtures/legacy-2018-autumn-am-39-65-review.json';

function paragraph(block: Block): string {
  assert(block.type === 'paragraph');
  return block.text;
}

test('2018年秋期旧午前問39・65の公式正答・分野・PDFの識別を固定する', () => {
  const original = legacy2018PaperReview.papers['2018h30a-fe-am'];
  assert.equal(review.questionPaperSHA256, original.questionSha256);
  assert.equal(review.answerPaperSHA256, original.answerSha256);
  const records = [[properties, review.matchedProperties], [requirements, review.requirementsProcess]] as const;
  for (const [definition, facts] of records) {
    const answer = original.answers[facts.number - 1];
    assert.equal(definition.source, `${review.collection}-${facts.number}`);
    assert.equal(answer, facts.officialAnswer);
    assert.equal(definition.sourceAnswer, answer);
    const fixed = readDistributionBundle().questions.find(q => q.id === 'question-ipa-' + definition.source);
    assert(fixed);
    assert.equal(fixed.learning.area, facts.officialArea);
    assert.equal(fixed.origin.sourceRefs[0].locator.page, facts.physicalPage);
    assert.equal('アイウエ'[definition.build(definition.reference).correctIndex ?? -1], answer);
    assert.equal(facts.physicalPage, facts.printedPage);
  }
});

test('2018年秋期旧午前問39は原表の全4組を保ち列見出しとa〜dの意味から独立に判定できる', () => {
  const facts = review.matchedProperties;
  const fixed = properties.build(properties.reference);
  assert(paragraph(fixed.prompt[0]).includes(facts.sourceHeadings.join('と')));
  assert.deepEqual(properties.fields, [{ name: '対応させる二つの特性', minimum: 0, maximum: 3 }]);
  const prompts = new Set<string>();
  const answers = new Set<number>();
  for (let index = 0; index < facts.rows.length; index++) {
    const body = properties.build([index]);
    assert.deepEqual(properties.build([index]), body);
    assert.equal(body.prompt.length, 5);
    const [question, ...descriptions] = body.prompt.map(paragraph);
    const match = /^JIS Q 27000:2014で扱う(.+)と(.+)について，下のa〜dを対応させた組はどれか。$/.exec(question);
    assert(match);
    const headings = match.slice(1);
    assert.equal(new Set(headings).size, 2);
    const termsByDescription = new Map<string, string>();
    for (const [position, description] of descriptions.entries()) {
      const matchingProperties = facts.properties.filter(property =>
        property.evidence.every(indicator => description.includes(indicator)));
      assert.equal(matchingProperties.length, 1);
      const [property] = matchingProperties;
      assert.equal(property.letter, 'abcd'[position]);
      assert(description.startsWith(property.letter + '　'));
      assert(facts.properties.every(other => !description.includes(other.term)));
      termsByDescription.set(property.letter, property.term);
    }
    assert.equal(termsByDescription.size, 4);
    const truth = body.choices.map(([block, ...rest], position) => {
      assert.equal(rest.length, 0);
      assert(block.type === 'table');
      assert.deepEqual(block.columns, headings);
      assert.deepEqual(block.rows, [facts.rows[position]]);
      const cells = block.rows[0].map(letter => termsByDescription.get(letter));
      return cells.every((term, column) => term === headings[column]);
    });
    assert.equal(truth.filter(Boolean).length, 1);
    const answer = truth.indexOf(true);
    assert.equal(body.correctIndex, answer);
    const [left, right] = facts.rows[answer];
    assert(body.explanation.includes(headings[0] + 'は' + left));
    assert(body.explanation.includes(headings[1] + 'は' + right));
    assert.equal(body.contexts, undefined);
    assert.equal(body.answerParts, undefined);
    prompts.add(question);
    answers.add(answer);
  }
  assert.equal(prompts.size, 4);
  assert.equal(answers.size, 4);
});

test('2018年秋期旧午前問39の二列・四肢は一つの選択表として表示される', () => {
  const bundle = readDistributionBundle();
  const question = bundle.questions.find(q => q.id === 'question-ipa-' + properties.source);
  assert(question);
  const markup = renderToStaticMarkup(createElement(AnswerChoices, {
    question,
    entry: { choiceOrder: question.choices.map(choice => choice.id), selectedPartChoices: {} },
    bundle,
    assetUrls: {},
    disabled: false,
    revealed: false,
  }));
  assert.equal(markup.match(/<table[ >]/g)?.length, 1);
  assert.equal(markup.match(/scope="col"/g)?.length, 2);
  assert.equal(markup.match(/scope="row"/g)?.length, 4);
  assert.equal(markup.match(/type="radio"/g)?.length, 4);
  assert.match(markup, /aria-label="イ 真正性 b。信頼性 a"/);
  assert.doesNotMatch(markup, /正答/);
});

test('2018年秋期旧午前問65は原問の六プロセスと四肢の役割を維持し全4条件で決まる', () => {
  const facts = review.requirementsProcess;
  assert.deepEqual(requirements.fields, [{ name: '作業を選ぶプロセス', minimum: 0, maximum: 3 }]);
  const prompts = new Set<string>();
  const answers = new Set<number>();
  for (let index = 0; index < facts.activities.length; index++) {
    const body = requirements.build([index]);
    assert.deepEqual(requirements.build([index]), body);
    assert.equal(body.prompt.length, 1);
    const question = paragraph(body.prompt[0]);
    assert(question.includes(facts.sourceProcessOrder.join('，')));
    const target = facts.activities.find(activity => question.endsWith(activity.process + 'プロセスで実施する作業はどれか。'));
    assert(target);
    assert.equal(body.choices.length, 4);
    const truth = body.choices.map(([block, ...rest], position) => {
      assert.equal(rest.length, 0);
      const choice = paragraph(block);
      const matchingActivities = facts.activities.filter(activity => activity.evidence.every(detail => choice.includes(detail)));
      assert.equal(matchingActivities.length, 1);
      const [activity] = matchingActivities;
      assert.equal(activity.label, 'アイウエ'[position]);
      if (activity.process === target.process) return true;
      const decisions: Readonly<Partial<Record<string, string>>> = activity.decisions;
      assert(decisions[target.process]);
      return false;
    });
    assert.equal(truth.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, truth.indexOf(true));
    assert.match(body.explanation, /関係者の要望・制約.*事業方針からの実施計画.*システム全体の構成.*ソフトウェアの設計と適格性確認/);
    assert.equal(body.answerParts, undefined);
    prompts.add(question);
    answers.add(truth.indexOf(true));
  }
  assert.equal(prompts.size, 4);
  assert.equal(answers.size, 4);
});

test('2018年秋期旧午前問39・65の入力域外を拒否する', () => {
  for (const definition of [properties, requirements]) {
    for (const values of [[], [0, 1], [-1], [4], [1.5], [NaN], [Infinity]]) {
      assert.throws(() => definition.build(values), (error: unknown) =>
        error instanceof DataError && error.code === 'PARAMETER_CONSTRAINT');
    }
  }
});
