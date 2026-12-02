import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { q10 } from '../../../src/core/generators/legacy-2007-spring-pm-10';

const originalRows = [
  ['Bishops',27,23], ['Kings',33,17], ['Knights',27,23], ['Pawns',12,38], ['Queens',32,18], ['Rooks',19,31],
];
const official = ['total == 0','team[i].average = (double)team[i].wins / total','pTeam[i] = &team[i]','rank = i + 1','pTeam[i]'];
const banks = [
  ['team[i].average < 0.0','team[i].average > 0.0','total != 0',official[0]],
  ['(double)team[i].average = team[i].wins / total','team[i].average = (double)(team[i].wins / total)',official[1],'team[i].average = team[i].wins / total'],
  [official[2],'pTeam[i] = team','team[i] = **pTeam','team[i] = *pTeam[i]'],
  ['rank++','rank = i',official[3],'rank = TEAMNUM - (i + 1)','rank = TEAMNUM - i'],
  ['(&team[i])','(&team[rank])',official[4],'pTeam[rank]'],
];
const build = (index: number) => q10.definition.build([index]);
function selected(body: ReturnType<typeof build>) {
  return body.answerParts!.map((part,i) => {
    const text = (choice: string) => {
      const block = body.choices[Number(choice.replace('choice-value-',''))-1][0];
      assert(block.type === 'code' && block.language === 'c'); return block.text;
    };
    assert.deepEqual(part.choiceIds.map(text), banks[i]);
    const key = body.partAnswers!.find(entry => entry.kind === 'choice' && entry.partId === part.id);
    assert(key?.kind === 'choice' && part.choiceIds.includes(key.choiceId));
    return text(key.choiceId);
  });
}
test('2007春午後問10の原版は五欄・原解答群と原例の六チームを保ち、空欄外の補記を解答前に示す', () => {
  const body = q10.original();
  assert.deepEqual(selected(body),official);
  assert.deepEqual(body.answerParts!.map(part => part.id),['part-a','part-b','part-c','part-d','part-e']);
  const tables=body.prompt.filter(block=>block.type==='table');
  assert.deepEqual(tables[0].rows.map(([name,w,l])=>[name,Number(w),Number(l)]),originalRows);
  assert.deepEqual(tables[1].rows.map(row=>row.slice(0,2)),[['1','Kings'],['2','Queens'],['3','Bishops'],['3','Knights'],['5','Rooks'],['6','Pawns']]);
  assert(body.prompt.some(block=>block.type==='paragraph' && block.text.includes('p.35') && block.text.includes('閉じ括弧とセミコロン')));
  assert.deepEqual(body,build(0));
  assert.deepEqual(Object.keys(q10.originalPageAlt()),['34','35','36','37']);
  for(const value of [-1,4,0.5]) assert.throws(()=>build(value));
});
test('2007春午後問10の全入力を順位の定義と独立に照合し、掲載コードをC17で実行して全行・未試合を確かめる', () => {
  const dir=mkdtempSync(path.join(tmpdir(),'opencbt-league-'));
  try {
    for(let index=0;index<4;index++){
      const body=build(index), keys=selected(body);
      const tables=body.prompt.filter(block=>block.type==='table');
      const input=tables[0].rows.map(([name,w,l])=>({name,w:Number(w),l:Number(l)}));
      assert.equal(input.length,6);
      assert(input.every(t=>/^[A-Za-z]{1,10}$/.test(t.name) && t.w+t.l>0));
      assert.equal(input.reduce((s,t)=>s+t.w-t.l,0),0);
      const dense=body.prompt.some(block=>block.type==='paragraph' && block.text.includes('直前の順位に1を加えた'));
      assert.deepEqual(keys,official.map((key,i)=>i===3&&dense?'rank++':key));
      const rates=input.map(t=>t.w/(t.w+t.l));
      const expected=input.map((t,i)=>{
        const above=rates.filter(rate=>rate>rates[i]);
        const rank=1+(dense?new Set(above).size:above.length);
        return [String(rank),t.name,String(t.w),String(t.l),rates[i].toFixed(3)];
      }).sort((a,b)=>Number(a[0])-Number(b[0]));
      assert.deepEqual(tables[1].rows,expected);
      const blocks=body.prompt.filter(b=>b.type==='code').map(b=>b.text);
      const program=[blocks.find(t=>t.startsWith('#include')),blocks.find(t=>t.startsWith('void printRank();'))];
      assert(program.every(Boolean));
      const filled=program.join('\n').replace(/［([abcde])］/g,(_,letter:string)=>keys['abcde'.indexOf(letter)]);
      const seed=input.map((t,i)=>`team[${i}] = (RECORD){"${t.name}",${t.w},${t.l},0};`).join('\n');
      // Stand-in for the problem's supplied sort. Preserve input order for equal rates.
      const native=filled+`
void sort(RECORD *items[TEAMNUM]) {
    for(int i=1;i<TEAMNUM;i++) {
        RECORD *current=items[i]; int j=i;
        while(j>0 && items[j-1]->average < current->average) {
            items[j]=items[j-1]; --j;
        }
        items[j]=current;
    }
}
int main(void) {
    ${seed}
    printRank();
    team[0].wins=0; team[0].losses=0;
    calcAverage();
    return team[0].average != 0.0;
}`;
      writeFileSync(path.join(dir,'program.c'),native);
      const compiled=spawnSync('cc',['-std=c17','-Werror','program.c','-o','program'],{cwd:dir,encoding:'utf8'});
      assert.equal(compiled.status,0,compiled.stderr);
      const run=spawnSync(path.join(dir,'program'),[],{encoding:'utf8'});
      assert.equal(run.status,0,run.stderr);
      assert.deepEqual(run.stdout.trim().split('\n').slice(1).map(line=>line.trim().split(/\s+/)),expected);
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
