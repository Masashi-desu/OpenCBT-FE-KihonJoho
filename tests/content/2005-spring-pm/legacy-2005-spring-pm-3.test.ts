import assert from 'node:assert/strict';
import test from 'node:test';
import { spring2005Pm3 } from '../../../src/core/generators/legacy-2005-spring-pm-3';

const read = (index: number) => {
  const body=spring2005Pm3.build([index]);
  return {body, banks:body.answerParts!.map(part=>part.choiceIds.map(id=>{
    const block=body.choices[Number(id.slice('choice-value-'.length))-1][0];
    assert(block.type==='formula'||block.type==='paragraph');
    return block.type==='formula'?block.alt:block.text;
  })), key:body.answerParts!.map(part=>{
    const answer=body.partAnswers!.find(a=>a.kind==='choice'&&a.partId===part.id);
    assert(answer?.kind==='choice');return part.choiceIds.indexOf(answer.choiceId);
  })};
};
// Treat each server as its own two-state component and sum integer probability weights.
function enumerate(sizes: number[], needed: number[], up: number[]) {
  const servers=sizes.flatMap((n,tier)=>Array<number>(n).fill(tier));
  let weight=0;
  for(let mask=0;mask<2**servers.length;mask++) {
    const running=[0,0,0]; let term=1;
    servers.forEach((tier,bit)=>{
      const on=Boolean(mask&(1<<bit));
      if(on)running[tier]++;
      term*=on?up[tier]:100-up[tier];
    });
    if(running.every((value,tier)=>value>=needed[tier]))weight+=term;
  }
  return weight/100**servers.length;
}
const equal=(a:number,b:number)=>Math.abs(a-b)<1e-10;
const formulaBank = (tier:string) => {
  const q='F'+tier+'／（F'+tier+'＋R'+tier+'）';
  return ['（1−'+q+'）²','（'+q+'）²','1−（1−'+q+'）²',q];
};
test('2005春午後問3は原図の台数・原公式4欄・数式群を保ち、層内外の独立を解答前に表示する',()=>{
  const {body,banks,key}=read(0);
  assert.deepEqual(key,[2,1,2,0]);
  assert.deepEqual(body.answerParts!.map(p=>p.label),['設問1 a','設問1 b','設問1 c','設問2']);
  assert.deepEqual(banks,[formulaBank('W'),formulaBank('A'),
    ['（UW＋UA＋UD）／3','1−（1−UW）（1−UA）（1−UD）','UW×UA×UD','UW，UA，UD の最小値'],
    ['A＞D＞W','A＞W＞D','D＞A＞W','D＞W＞A','W＞A＞D','W＞D＞A']]);
  const fig=body.prompt.find(b=>b.type==='diagram');
  assert(fig?.type==='diagram'&&/Webサーバ1・2/.test(fig.alt)&&/APサーバ1・2/.test(fig.alt)&&/DBサーバ1台/.test(fig.alt));
  const stem=body.prompt.flatMap(b=>b.type==='paragraph'?[b.text]:[]).join(' ');
  assert.match(stem,/増設分を含む.*層内でも層をまたいでも相互に独立/);
  assert.match(stem,/Web→AP→DB.*DB→AP→Web/);
  for(const input of [[-1],[4],[],[1,2],[0.5]]) assert.throws(()=>spring2005Pm3.build(input));
});
test('4条件の全サーバ状態を列挙し、同じ公式式の選択肢が誤答を含めて識別でき、増設先の順位が一意になることを確認する',()=>{
  for(const [index,[web,ap,pct]] of [[1,2,90],[2,1,80],[1,2,75],[2,1,85]].entries()){
    const {body,banks,key}=read(index);
    const stem=body.prompt.flatMap(b=>b.type==='paragraph'?[b.text]:[]).join(' ');
    assert(stem.includes('Webでは少なくとも'+web+'台，APでは少なくとも'+ap+'台，DBでは少なくとも1台'));
    assert(stem.includes('等しく'+pct/100+'である'));
    const ups=[63,78,89], needed=[web,ap,1], sizes=[2,2,1];
    const tierRates=needed.map((r,t)=>{
      const n=sizes.map((size,i)=>i===t?size:0);
      const k=needed.map((required,i)=>i===t?required:0);
      return enumerate(n,k,ups);
    });
    for(const t of [0,1]){
      const q=ups[t]/100;
      const candidates=[(1-q)**2,q*q,1-(1-q)**2,q];
      assert.deepEqual(candidates.flatMap((v,i)=>equal(v,tierRates[t])?[i]:[]),[key[t]]);
    }
    const [w,a,d]=tierRates, combined=enumerate(sizes,needed,ups);
    const cCandidates=[(w+a+d)/3,1-(1-w)*(1-a)*(1-d),w*a*d,Math.min(w,a,d)];
    assert.deepEqual(cCandidates.flatMap((v,i)=>equal(v,combined)?[i]:[]),[key[2]]);
    const achieved=sizes.map((_,extra)=>enumerate(sizes.map((size,i)=>size+Number(i===extra)),needed,[pct,pct,pct]));
    assert.equal(new Set(achieved).size,3);
    const order=['W','A','D'].sort((left,right)=>achieved['WAD'.indexOf(right)]-achieved['WAD'.indexOf(left)]).join('＞');
    assert.deepEqual(banks[3].flatMap((s,i)=>s===order?[i]:[]),[key[3]]);
    achieved.forEach((v,i)=>assert(body.explanation.includes('WAD'[i]+'＝'+v)));
  }
});
