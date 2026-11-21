import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DataError } from '../../../src/core/errors';
import { legacy2008SpringAm70Definition as definition } from '../../../src/core/generators/legacy-2008-spring-am-70';
import type { Block } from '../../../src/core/types';
import official from '../../fixtures/legacy-2008-spring-am-official-answers.json';
import reviewed from '../../fixtures/legacy-2008-spring-am-70-review.json';

function paragraph(blocks: Block[]): string {
  assert.equal(blocks.length, 1);
  const block = blocks[0];
  assert(block.type === 'paragraph');
  return block.text;
}

test('2008年春期旧午前問70の出典と基準正答が公式解答表に一致する', () => {
  const source = official.records.find(row => row.number === reviewed.number);
  assert(source);
  assert.equal(source.source, reviewed.source);
  assert.equal(source.physicalPage, reviewed.physicalPage);
  assert.equal(source.printedPage, reviewed.printedPage);
  assert.equal(official.questionPaperSHA256, reviewed.questionPaperSHA256);
  assert.equal(official.answerPaperSHA256, reviewed.answerPaperSHA256);
  assert.equal(source.officialKey, reviewed.officialKey);
  assert.equal(definition.source, reviewed.source);
  assert.equal(definition.sourceAnswer, source.officialKey);
  assert.equal('アイウエ'[definition.build(definition.reference).correctIndex ?? -1], source.officialKey);
});

test('2008年時点の所属・規格活動を照合し全4条件で4肢の真偽が一意になる', () => {
  assert.deepEqual(definition.fields, [{ name: '2008年時点の機関', minimum: 0, maximum: 3 }]);
  assert.equal(reviewed.roles.length, 4);
  const prompts = new Set<string>();
  const answers = new Set<number>();
  for (let index = 0; index < reviewed.roles.length; index++) {
    const body = definition.build([index]);
    assert.deepEqual(definition.build([index]), body);
    const stem = paragraph(body.prompt);
    assert.match(stem, /^2008年当時の.+の役割を表す説明はどれか。$/);
    const askedRoles = reviewed.roles.filter(role => stem.includes(role.organization));
    assert.equal(askedRoles.length, 1);
    const [asked] = askedRoles;
    const texts = body.choices.map(paragraph);
    assert.equal(new Set(texts).size, 4);
    const matches = texts.map((description, position) => {
      const described = reviewed.roles.filter(role => role.descriptionEvidence.every(word => description.includes(word)));
      assert.equal(described.length, 1, `肢${'アイウエ'[position]}の機関の特定`);
      const [role] = described;
      assert.equal(role.position, 'アイウエ'[position]);
      assert(reviewed.roles.every(item => !description.includes(item.organization)));
      if (role.organization === asked.organization) return true;
      const reasons: Readonly<Partial<Record<string, string>>> = role.falseMatchReasons;
      assert(reasons[asked.organization]);
      return false;
    });
    assert.equal(matches.filter(Boolean).length, 1);
    assert.equal(body.correctIndex, matches.indexOf(true));
    for (const detail of asked.explanationEvidence) assert(body.explanation.includes(detail));
    assert.equal(body.contexts, undefined);
    assert.equal(body.answerParts, undefined);
    prompts.add(stem);
    answers.add(matches.indexOf(true));
  }
  assert.equal(prompts.size, reviewed.roles.length);
  assert.equal(answers.size, reviewed.roles.length);
});

test('2008年春期旧午前問70の入力域外を拒否する', () => {
  for (const values of [[], [0, 1], [-1], [4], [1.5], [NaN], [Infinity]]) {
    assert.throws(() => definition.build(values), (error: unknown) =>
      error instanceof DataError && error.code === 'PARAMETER_CONSTRAINT');
  }
});
