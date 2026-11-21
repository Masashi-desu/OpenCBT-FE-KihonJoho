import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2016AutumnAm55Definition as desk } from '../../../src/core/generators/legacy-2016-autumn-am-55';
import { legacy2016AutumnAm56Definition as sms } from '../../../src/core/generators/legacy-2016-autumn-am-56';
import type { Block } from '../../../src/core/types';
import { deskReview, smsReview } from '../../fixtures/legacy-2016-autumn-am-55-56-review';

function singleParagraph(blocks: Block[]) {
  assert.equal(blocks.length, 1);
  const [block] = blocks;
  assert.equal(block.type, 'paragraph');
  return block.text;
}

function matchingRoles(choices: string[], criteria: typeof deskReview.criteria) {
  return choices.map(choice => criteria.filter(role => role.accepts.some(
    profile => profile.all.every(requirement => requirement.test(choice)))).map(role => role.term));
}

test('2016 autumn AM 55 preserves the official key and three ITIL 2011 layouts plus the independent staffing distractor', () => {
  assert.equal(desk.source, '2016h28a-fe-am-55');
  assert.equal(desk.sourceAnswer, deskReview.officialKey);
  assert.deepEqual(desk.reference, [0]);
  assert.deepEqual(desk.fields, [{ name: 'caseIndex', minimum: 0, maximum: 3 }]);
  const stems = new Set<string>(), virtualDescriptions = new Set<string>();
  for (const { value, asks, layout, truth } of deskReview.cases) {
    const body = desk.build([value]);
    const stem = singleParagraph(body.prompt);
    stems.add(stem);
    assert.match(stem, /ITIL 2011のサービスデスク組織/);
    assert.ok(stem.endsWith(`${asks}に当たる例はどれか。`));
    const choices = body.choices.map(singleParagraph);
    assert.equal(new Set(choices).size, 4);
    const roles = matchingRoles(choices, deskReview.criteria);
    assert.deepEqual(roles, deskReview.choiceRoles.map(term => [term]));
    const actualTruth = roles.map(matches => matches.includes(layout));
    assert.deepEqual(actualTruth, truth);
    assert.equal(actualTruth.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, actualTruth.indexOf(true));
    if (layout === '仮想') virtualDescriptions.add(choices[0]);
    assert.ok(body.explanation.startsWith(asks));
    assert.match(body.explanation, /兼任の可否.*職務の決め方.*配置/);
    assert.match(body.explanation, /Information Technology Infrastructure Library/);
  }
  assert.equal(stems.size, deskReview.cases.length);
  assert.equal(virtualDescriptions.size, 2);
  assert.equal('アイウエ'[desk.build([0]).correctIndex!], deskReview.officialKey);
});

test('2016 autumn AM 56 preserves the official key, 2012 edition and distinct SMS activities for all PDCA phases', () => {
  assert.equal(sms.source, '2016h28a-fe-am-56');
  assert.equal(sms.sourceAnswer, smsReview.officialKey);
  assert.deepEqual(sms.reference, [0]);
  assert.deepEqual(sms.fields, [{ name: 'caseIndex', minimum: 0, maximum: 3 }]);
  const stems = new Set<string>();
  for (const { value, asks, truth } of smsReview.cases) {
    const body = sms.build([value]);
    const stem = singleParagraph(body.prompt);
    stems.add(stem);
    assert.match(stem, /^JIS Q 20000-1:2012.*サービスと、.*サービスマネジメントシステム（SMS）をともにPDCAで管理/);
    assert.ok(stem.endsWith(`SMSの${asks}に当たる活動はどれか。`));
    const choices = body.choices.map(singleParagraph);
    assert.equal(new Set(choices).size, 4);
    const roles = matchingRoles(choices, smsReview.criteria);
    assert.deepEqual(roles, smsReview.choiceRoles.map(term => [term]));
    const actualTruth = roles.map(matches => matches.includes(asks));
    assert.deepEqual(actualTruth, truth);
    assert.equal(actualTruth.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, actualTruth.indexOf(true));
    assert.ok(body.explanation.startsWith(`${asks}は、`));
    assert.match(body.explanation, /実際の割当てに先立って定める/);
    assert.match(body.explanation, /個々の改善の日程決め.*SMS全体を設計する計画.*区別/);
    assert.match(body.explanation, /Service Management System/);
  }
  assert.equal(stems.size, smsReview.cases.length);
  assert.equal('アイウエ'[sms.build([0]).correctIndex!], smsReview.officialKey);
});

test('2016 autumn AM 55–56 reject unreviewed selectors and keep single-choice explanations order independent', () => {
  for (const definition of [desk, sms]) {
    for (const values of [[], [-1], [4], [0.5], [NaN], [Infinity], [0, 1]]) {
      assert.throws(() => definition.build(values), /PARAMETER_CONSTRAINT/);
    }
    for (let value = 0; value <= 3; value++) {
      const body = definition.build([value]);
      assert.equal(body.answerParts, undefined);
      assert.equal(body.partAnswers, undefined);
      assert.doesNotMatch(body.explanation, /[アイウエ](?:は、|では、|が正解)/);
    }
  }
});
