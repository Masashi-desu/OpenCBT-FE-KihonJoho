import assert from 'node:assert/strict';
import test from 'node:test';
import { spring2006Pm3 } from '../../../src/core/generators/legacy-2006-spring-pm-3';

const model = [
  { speeds:[100,40,80,40], up:[9,9,8,9], demand:[40,50,100] },
  { speeds:[130,40,80,40], up:[9,9,8,9], demand:[50,90,100] },
  { speeds:[100,40,80,80], up:[9,8,9,9], demand:[40,80,100] },
  { speeds:[140,50,70,50], up:[9,8,9,9], demand:[50,65,100] },
];
const rateBank = ['0.648','0.72','0.8','0.81','0.882','0.9'];
const methodBank = ['（1）だけ','（2）だけ','（3）だけ','（1）又は（2）','（1）又は（3）','（2）又は（3）'];
const indexSets = ['1','2','3','1,2','1,3','2,3'];
function calculate(spec: typeof model[number], method: number) {
  const totals = [0,0,0];
  const limit = method ? 16 : 8;
  let fullyAvailable = 0;
  for(let mask=0;mask<limit;mask++){
    const on = Array.from({length:method ? 4 : 3},(_,i)=>Boolean(mask&(1<<i)));
    const weight = on.reduce((v,up,i)=>v*(up ? spec.up[i] : 10-spec.up[i]),1);
    const [ab, left, right, extra = 0] = on.map((u,i)=>u ? spec.speeds[i] : 0);
    // The two A/C cuts in this topology are sufficient. Each includes the direct link, when present.
    const cutA=ab+(method===1||method===3 ? extra : 0);
    const cutC=left+right+(method===2||method===3 ? extra : 0);
    const actual=Math.min(cutA,cutC);
    if(mask===limit-1) fullyAvailable=actual;
    spec.demand.forEach((required,j)=>{ if(actual>=required) totals[j]+=weight; });
  }
  return { rates:totals.map(v=>v/(method ? 10000 : 1000)), maximum:fullyAvailable };
}
const build = (index: number) => spring2006Pm3.build([index]);
function read(body: ReturnType<typeof build>) {
  return body.answerParts!.map(part=>{
    const bank=part.choiceIds.map(id=>{
      const block=body.choices[Number(id.slice('choice-value-'.length))-1][0]; assert(block.type==='paragraph'); return block.text;
    });
    const key=body.partAnswers!.find(x=>x.kind==='choice'&&x.partId===part.id); assert(key?.kind==='choice');
    return { bank, index:part.choiceIds.indexOf(key.choiceId) };
  });
}
test('2006春午後問3は原図・公式4欄と解答群を保ち、受験者に独立性の補足を示す',()=>{
  const first=build(0);
  assert.deepEqual(first.answerParts!.map(part=>part.id),['part-a','part-b','part-c','part-d']);
  assert.deepEqual(read(first).map(x=>x.index),[4,1,5,2]);
  assert(first.prompt.some(b=>b.type==='paragraph'&&b.text.includes('互いに独立')&&b.text.includes('原冊子')));
  const diagrams=first.prompt.filter(b=>b.type==='diagram');
  assert.deepEqual(diagrams.map(d=>d.scene.kind==='source_figure' && d.scene.profile),[
    'legacy-2006-spring-pm-3-network-initial','legacy-2006-spring-pm-3-network-additions']);
  assert.deepEqual(calculate(model[0],0), {rates:[0.882,0.72,0.648],maximum:100});
  assert.deepEqual(calculate(model[0],1), {rates:[0.9702,0.72,0.648],maximum:120});
  assert.deepEqual(calculate(model[0],2), {rates:[0.8982,0.8658,0.7128],maximum:100});
  assert.deepEqual(calculate(model[0],3), {rates:[0.9882,0.8658,0.7128],maximum:140});
});
test('2006春午後問3の各入力・全案・全回線状態を整数確率の独立なカット検算で比較する',()=>{
  for(const [i,spec] of model.entries()){
    const body=build(i), [ab,slow,fast,added]=spec.speeds, keys=read(body);
    assert.deepEqual(keys.map(x=>x.bank),[rateBank,rateBank,methodBank,methodBank]);
    const graphs=body.prompt.filter(b=>b.type==='diagram');
    for(const d of graphs){
      assert(d.scene.kind==='source_figure'); assert.deepEqual(d.scene.values,[i]);
      assert(d.alt.includes(ab+' Mbps・稼働率0.9')); assert(d.alt.includes(slow+' Mbps・'+spec.up[1]/10));
      assert(d.alt.includes(fast+' Mbps・'+spec.up[2]/10));
    }
    assert(graphs[1].alt.includes(added+' Mbps・稼働率0.9'));
    const demand=body.prompt.find(b=>b.type==='paragraph'&&b.text.includes('週末には'));
    assert(demand?.type==='paragraph'&&demand.text.includes('週末には'+spec.demand[1]+' Mbps')&&
      demand.text.includes('月末には'+spec.demand[2]+' Mbps')&&demand.text.includes('通常時には'+spec.demand[0]+' Mbps'));
    const base=calculate(spec,0), alternatives=[1,2,3].map(m=>calculate(spec,m));
    const improve=alternatives.flatMap((x,m)=>x.rates.every((r,j)=>r>base.rates[j])?[m+1]:[]);
    const faster=improve.filter(m=>alternatives[m-1].maximum>base.maximum);
    const solutions=[rateBank.indexOf(String(base.rates[0])),rateBank.indexOf(String(base.rates[1])),
      indexSets.indexOf(improve.join(',')),indexSets.indexOf(faster.join(','))];
    assert(!solutions.includes(-1)); assert.deepEqual(keys.map(k=>k.index),solutions);
    for(const a of alternatives) assert(body.explanation.includes(a.rates.join('，')));
  }
  for (const x of [-1,1.5,4]) assert.throws(()=>build(x));
});
