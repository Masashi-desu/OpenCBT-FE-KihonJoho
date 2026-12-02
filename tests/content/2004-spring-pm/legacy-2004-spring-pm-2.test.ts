import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spring2004Pm2 } from '../../../src/core/generators/legacy-2004-spring-pm-2';
import { transactionBars } from '../../../src/core/generators/legacy-2004-spring-pm-2-model';

const keys = ['A','B','C','D','E'];
// These entries transcribe the approved initial values and the chronological journal, independently of the builder.
const fixtures = [
  { start:[1000,1500,3000,2000,500], before:false, ops:[100,-500,300,500,200,-100] },
  { start:[1200,1800,2300,1600,900], before:true,  ops:[200,-600,200,400,300,-300] },
  { start:[1600,2200,1800,2100,800], before:false, ops:[300,-700,500,600,400,-200] },
  { start:[1400,2000,2600,1700,700], before:true,  ops:[200,-400,300,300,500,-200] },
];

function recover(start: number[], changes: number[], before: boolean) {
  const names = ['A','A','D','B','C','E'];
  const owners = ['TR1','TR3','TR3','TR2','TR2','TR4'];
  const times = [1.1,before ? 3.3 : 5,6.1,7,8.4,8.5];
  const crash = start.slice();
  const journal = changes.map((delta,i) => {
    const column=keys.indexOf(names[i]), old=crash[column];
    crash[column] += delta;
    return {time:times[i], name:owners[i], column, old, next:crash[column]};
  });
  const checkpoint=crash.slice();
  for (const record of journal.slice().reverse()) if (record.time>4) checkpoint[record.column]=record.old;
  const restored=checkpoint.slice();
  const completed = new Set(['TR1','TR3','TR4']);
  for (const record of journal) if (record.time>4 && completed.has(record.name)) restored[record.column]=record.next;
  const affected=[...new Set(journal.filter(e=>e.time>4).map(e=>e.name))].sort();
  return {checkpoint,restored,affected,reprocess:affected.filter(t=>!completed.has(t)),journal};
}

test('2004春午後問2は四つの図で全更新・コミットと解答前の条件を照合する', () => {
  for (const [i,fixture] of fixtures.entries()) {
    const body=spring2004Pm2.build([i]), bars=transactionBars(i);
    assert.deepEqual(bars.map(b=>b.committed),[true,false,true,true]);
    assert(bars[0].end<4 && bars[2].start<4 && bars[2].end>4 && bars[3].start>4 && bars[1].end===10);
    const operations=bars.flatMap(row=>row.operations.map(op=>({...op,owner:row.id}))).sort((a,b)=>a.time-b.time);
    const expected=recover(fixture.start,fixture.ops,fixture.before).journal;
    assert.deepEqual(operations.map(o=>[o.owner,o.time<4,o.label]),expected.map(e=>[
      e.name,e.time<4,keys[e.column]+(e.next>e.old?'＋':'−')+Math.abs(e.next-e.old)]));
    const intro=body.prompt.find(block=>block.type==='table');
    assert(intro?.type==='table');
    assert.deepEqual(intro.rows.map(([name,value])=>[name,Number(value.replaceAll(',',''))]),keys.map((k,j)=>[k,fixture.start[j]]));
    const prompt=body.prompt.flatMap(b=>b.type==='paragraph'?[b.text]:[]).join(' ');
    assert(prompt.includes('すべてのログ') && prompt.includes(fixture.before?'チェックポイントの前':'チェックポイントの後'));
    const diagram=body.prompt.find(block=>block.type==='diagram');
    assert(diagram?.type==='diagram' && diagram.alt.includes('TR2') && diagram.alt.includes('実行中'));
    assert(diagram.alt.includes((fixture.before?'チェックポイント前':'チェックポイント後')+'に'+operations[1].label));
  }
});

test('2004春午後問2は更新前ログの逆適用とコミット済みの再適用で各解答群の全候補を照合する', () => {
  for (const [i,fixture] of fixtures.entries()) {
    const result=recover(fixture.start,fixture.ops,fixture.before);
    const body=spring2004Pm2.build([i]);
    const expected=[result.affected.join('，'),result.checkpoint,result.restored,result.reprocess.join('，')];
    const letters=[];
    assert.deepEqual(body.answerParts!.map(p=>p.label),['設問1','設問2','設問3','設問4']);
    for (const [n,part] of body.answerParts!.entries()) {
      assert.equal(part.choiceIds.length,4);
      const matches=part.choiceIds.filter(id=>{
        const option=body.choices[Number(id.split('-').at(-1))-1][0];
        if(n===1||n===2) {
          assert(option.type==='table'); assert.deepEqual(option.rows.map(([k])=>k),keys);
          return JSON.stringify(option.rows.map(([,v])=>Number(v.replaceAll(',',''))))===JSON.stringify(expected[n]);
        }
        assert(option.type==='paragraph');return option.text===expected[n];
      });
      assert.equal(matches.length,1);
      assert.deepEqual(body.partAnswers![n],{kind:'choice',partId:part.id,choiceId:matches[0]});
      letters.push('アイウエ'[part.choiceIds.indexOf(matches[0])]);
    }
    assert.equal(letters.join(''),fixture.before?'ウアアア':'ウエアア');
    if(i===0){
      assert.deepEqual(result.checkpoint,[1100,1500,3000,2000,500]);
      assert.deepEqual(result.restored,[600,1500,3000,2300,400]);
    }
  }
});
