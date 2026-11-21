import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2019SpringAm41Definition as risk } from '../../../src/core/generators/legacy-2019-spring-am-41';
import { legacy2019SpringAm51Definition as project } from '../../../src/core/generators/legacy-2019-spring-am-51';
import type { Block } from '../../../src/core/types';
import { projectReview, riskReview } from '../../fixtures/legacy-2019-spring-am-41-51-review';

function paragraph(block: Block) {
  assert.equal(block.type, 'paragraph');
  return block.text;
}

function singleParagraph(blocks: Block[]) {
  assert.equal(blocks.length, 1);
  return paragraph(blocks[0]);
}

test('2019 spring AM 41 retains the official key and distinguishes magnitude from the post-evaluation order of action', () => {
  assert.equal(risk.source, '2019h31h-fe-am-41');
  assert.equal(risk.sourceAnswer, riskReview.officialKey);
  assert.deepEqual(risk.reference, [0]);
  assert.deepEqual(risk.fields, [{ name: 'caseIndex', minimum: 0, maximum: 3 }]);
  const stems = new Set<string>();
  for (const { value, term, truth } of riskReview.cases) {
    const body = risk.build([value]);
    const stem = singleParagraph(body.prompt);
    stems.add(stem);
    assert.match(stem, /^JIS Q 27000:2014を参照/);
    assert.ok(stem.endsWith(`${term}に当たるものはどれか。`));
    const choices = body.choices.map(singleParagraph);
    assert.equal(new Set(choices).size, 4);
    const roles = choices.map(choice => riskReview.choiceTerms.filter((_, index) =>
      riskReview.clues[index].every(clue => clue.test(choice))));
    assert.deepEqual(roles, riskReview.choiceTerms.map(choiceTerm => [choiceTerm]));
    const actualTruth = roles.map(matches => matches.includes(term));
    assert.deepEqual(actualTruth, truth);
    assert.equal(actualTruth.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, actualTruth.indexOf(true));
    assert.ok(body.explanation.startsWith(`${term}は、`));
    assert.match(body.explanation, /リスクの大きさが同じでも.*期限などによって対応の順序/);
    assert.match(body.explanation, /特定の算出方法は前提にしていない/);
  }
  assert.equal(stems.size, riskReview.cases.length);
  assert.equal('アイウエ'[risk.build([0]).correctIndex!], riskReview.officialKey);
});

test('2019 spring AM 51 retains two separately reviewed purposes in the same subject group', () => {
  assert.equal(project.source, '2019h31h-fe-am-51');
  assert.equal(project.sourceAnswer, projectReview.officialKey);
  assert.deepEqual(project.reference, [0]);
  assert.deepEqual(project.fields, [{ name: 'caseIndex', minimum: 0, maximum: 3 }]);
  const purposes = new Set<string>();
  for (const { value, expected, truth } of projectReview.cases) {
    const body = project.build([value]);
    assert.equal(body.prompt.length, 4);
    const [stem, title, firstPurpose, secondPurpose] = body.prompt.map(paragraph);
    assert.match(stem, /二つの目的.*いずれも含まれる対象群はどれか。$/);
    assert.equal(title, '〔目的〕');
    assert.match(firstPurpose, /^目的1　/);
    assert.match(secondPurpose, /^目的2　/);
    purposes.add(firstPurpose + secondPurpose);
    assert.deepEqual(body.choices.map(singleParagraph), projectReview.choiceTerms);
    const firstFits = projectReview.firstPurposeCriteria.map(clues => clues.every(clue => clue.test(firstPurpose)));
    const secondFits = projectReview.secondPurposeCriteria.map(clues => clues.every(clue => clue.test(secondPurpose)));
    assert.deepEqual(firstFits, truth);
    assert.deepEqual(secondFits, truth);
    const matchesBoth = firstFits.map((match, index) => match && secondFits[index]);
    assert.equal(matchesBoth.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, matchesBoth.indexOf(true));
    assert.equal(projectReview.choiceTerms[body.correctIndex!], expected);
    assert.ok(body.explanation.startsWith(`${expected}では、`));
    assert.match(body.explanation, /成果物の追加や削除の影響を管理する活動/);
    assert.match(body.explanation, /将来起きるか分からない事象/);
  }
  assert.equal(purposes.size, projectReview.cases.length);
  assert.equal('アイウエ'[project.build([0]).correctIndex!], projectReview.officialKey);
});

test('2019 spring AM 41 and 51 reject unreviewed selectors and do not rely on choice labels', () => {
  for (const definition of [risk, project]) {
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
