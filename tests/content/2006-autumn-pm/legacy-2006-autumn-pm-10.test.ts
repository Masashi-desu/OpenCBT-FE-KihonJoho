import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { q10, q10Examples, q10Pattern } from '../../../src/core/generators/legacy-2006-autumn-pm-10';

const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const variations = [
  ['XYZ', '0123456789'], ['QRS', 'abcdefghijklmnopqrstuvwxyz'],
  ['ghj', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], ['147', '0123456789'],
] as const;
function slot(input: number, i: number) {
  const body = q10.definition.build([input]);
  const part = body.answerParts![i], answer = body.partAnswers![i];
  assert.equal(part.id, 'part-' + 'abcdef'[i]);
  assert(answer.kind === 'choice' && answer.partId === part.id);
  const bank = part.choiceIds.map(id => {
    const block = body.choices[Number(id.split('-').at(-1)) - 1][0];
    assert(block.type === 'code' || block.type === 'paragraph');
    return block.text;
  });
  return { bank, key: part.choiceIds.indexOf(answer.choiceId) };
}
// Parse the notation into sets of accepted characters. Only one complete token can match
// one character. Invalid answer candidates never reach the C implementation.
function tokenSets(pattern: string): string[] | undefined {
  const parts: string[] = [];
  for (let i = 0; i < pattern.length;) {
    const first = pattern[i++];
    if (first === '[' || first === '{') {
      const last = pattern.indexOf(first === '[' ? ']' : '}', i);
      if (last < i) return undefined;
      const items = pattern.slice(i, last);
      parts.push([...alphabet].filter(c => first === '[' ? items.includes(c) : !items.includes(c)).join(''));
      i = last + 1;
    } else if (first === '$') {
      if (i === pattern.length) return undefined;
      const escaped = pattern[i++];
      const category: Record<string, string> = { N: '0123456789', L: 'abcdefghijklmnopqrstuvwxyz', U: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' };
      parts.push(category[escaped] ?? escaped);
    } else parts.push(first === '@' ? alphabet : first);
  }
  return parts;
}
function evaluate(target: string, pattern: string) {
  const conditions = tokenSets(pattern);
  assert(conditions);
  const compared = Math.min(conditions.length, target.length);
  const firstMismatch = conditions.slice(0, compared).findIndex((set, at) => !set.includes(target[at]));
  if (firstMismatch >= 0) return { code: target.length - firstMismatch, passed: firstMismatch, tested: firstMismatch + 1 };
  return { code: conditions.length === target.length ? 0 : -1, passed: compared, tested: compared };
}
function accepted(pattern: string) {
  const parts = tokenSets(pattern);
  return !parts || parts.length !== 1 ? '' : [...alphabet].filter(c => parts[0].includes(c)).join('');
}

test('2006秋午後問10の編集箇所、六欄の全選択肢・正答の一意性と4条件の図表を照合する', () => {
  assert.deepEqual(q10.original(), q10.definition.build([0]));
  assert.deepEqual(Object.keys(q10.originalPageAlt()), ['34','35','36','37']);
  const returnOptions = ['0','−1','対象文字列の文字数','検査した対象文字数','検査して条件を満足していた対象文字数',
    '検査していない対象文字数＋1','検査していない対象文字数＋2'];
  for (const [i, [letters, category]] of variations.entries()) {
    const body = q10.definition.build([i]);
    const text = body.prompt.flatMap(b => b.type === 'paragraph' ? [b.text] : []).join('\n');
    assert(text.includes('原冊子p.37') && text.includes('同時に終わる') && text.includes('intで表現'));
    assert(body.prompt.some(b => b.type === 'diagram' && b.alt === q10Pattern.alt([i])));
    const table = q10Examples.panel([i]);
    const [,target] = table.rows[0];
    for (const [,pattern] of table.rows.slice(1)) assert.equal(evaluate(target, pattern).code, 0);
    if (i === 0) assert.deepEqual(table.rows.map(r => r[1]), ['FE2006','FE2@06','F$U2006']);
    const letterSet = [...alphabet].filter(c => letters.includes(c)).join('');
    const complement = [...alphabet].filter(c => !letters.includes(c)).join('');
    for (const [j, expected] of [alphabet, category, letterSet, complement].entries()) {
      const { bank, key } = slot(i, j);
      assert.deepEqual(bank, j < 2 ? ['@','$A','$L','$LU','$N','$U','$@']
        : ['['+letters+']','{'+letters+'}','$'+letters+'$','$['+letters+'$]','${'+letters+'$}']);
      const matches = bank.flatMap((item, at) => accepted(item) === expected ? [at] : []);
      assert.deepEqual(matches, [key]);
    }
    for (const j of [4,5]) {
      const { bank, key } = slot(i,j);
      assert.deepEqual(bank, returnOptions);
      const examples = j === 4 ? [['A','@'],['abc','$L@@'],['1234','@@@@']]
        : [['Z123','[AB]@@@'],['AZ12','@{Z}@@'],['A1','@X'],['abZcd','@@$L@@']];
      const numeric = examples.map(([s,p]) => {
        const r = evaluate(s,p), rest = s.length-r.tested;
        return { code: r.code, options:[0,-1,s.length,r.tested,r.passed,rest+1,rest+2] };
      });
      assert.deepEqual(bank.flatMap((_,at) => numeric.every(r => r.code === r.options[at]) ? [at] : []), [key]);
    }
  }
  assert.deepEqual([...Array(6).keys()].map(j => slot(0,j).key),[0,4,0,1,0,5]);
  for (const bad of [-1,4,1.5]) assert.throws(() => q10.definition.build([bad]));
});

test('2006秋午後問10に表示するCを独立したトークン集合と照合し、完全一致・途中不一致・長さ違いを判別する', () => {
  const blocks = q10.definition.build([0]).prompt.filter(b => b.type === 'code');
  assert.equal(blocks.length, 1);
  const points: [string,string][] = [['',''],['A',''],['','@'],['AAA','@@'],['aa','@@@']];
  for (const c of alphabet) {
    for (const token of ['@','$A','$L','$N','$U','$@','[XZ7]','{XZ7}','A','7']) {
      points.push([c,token], ['f'+c+'9','$L'+token+'$N'], ['f'+c+'9','$L'+token]);
    }
  }
  for (let i = 0; i < variations.length; i++) {
    const [[,target],...patterns] = q10Examples.panel([i]).rows;
    for (const [,p] of patterns) points.push([target,p]);
  }
  const dir = mkdtempSync(path.join(tmpdir(),'opencbt-pattern-'));
  try {
    const source = path.join(dir,'pattern.c'), executable = path.join(dir,'pattern');
    const rows = points.map(([s,p]) => '{'+JSON.stringify(s)+','+JSON.stringify(p)+','+evaluate(s,p).code+'}').join(',\n');
    const harness = 'struct Case {char *target; char *pattern; int expected;};\n'
      + 'int main(void){ struct Case cases[] = {'+rows+'};\n'
      + 'for(size_t i=0;i<sizeof cases/sizeof cases[0];++i)\n'
      + '  if(pattern_match_string(cases[i].target,cases[i].pattern)!=cases[i].expected) return 1;\nreturn 0;}';
    writeFileSync(source,blocks[0].text+'\n'+harness);
    const compile = spawnSync('cc',['-std=c17','-pedantic-errors',source,'-o',executable],{encoding:'utf8',timeout:15000});
    assert.equal(compile.status,0,compile.error?.message ?? compile.stderr);
    const run = spawnSync(executable,[],{encoding:'utf8',timeout:10000});
    assert.equal(run.status,0,run.error?.message ?? run.stderr);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
