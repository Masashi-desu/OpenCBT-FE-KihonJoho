import assert from 'node:assert/strict';
import test from 'node:test';
import { q11 } from '../../../src/core/generators/legacy-2005-spring-pm-11';
const load=(i:number)=>{
  const q=q11.definition.build([i]), groups=q.answerParts!.map(part=>part.choiceIds.map(id=>{
    const block=q.choices[Number(id.split('-').at(-1))-1][0];assert(block.type==='code');return block.text;
  }));
  const keys=q.answerParts!.map(part=>{
    const a=q.partAnswers!.find(candidate=>candidate.kind==='choice'&&candidate.partId===part.id);assert(a?.kind==='choice');
    return part.choiceIds.indexOf(a.choiceId);
  });
  const lines=q.prompt.flatMap(b=>b.type==='code'?b.text.split('\n').filter(line=>/^\s*\d+  /.test(line)):[]);
  return {q,groups,keys,lines};
};
type Civil=[number,number,number];
function daysInMonth(y:number,m:number){
  return [31,y%4===0&&(y%100!==0||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31][m-1];
}
function ordinal([y,m,d]:Civil){
  let days=365*(y-1)+Math.floor((y-1)/4)-Math.floor((y-1)/100)+Math.floor((y-1)/400);
  for(let k=1;k<m;k++)days+=daysInMonth(y,k);
  return days+d;
}
type Loan = {borrow:Civil;first:Civil;day:number;rate:number;amount:number;count:number;inc:boolean};
const calendar:Loan[]=[
  {borrow:[2005,6,1],first:[2005,6,30],day:31,rate:5000,amount:5000000,count:9,inc:true},
  {borrow:[2007,12,3],first:[2007,12,31],day:31,rate:4250,amount:4000000,count:6,inc:false},
  {borrow:[2008,1,15],first:[2008,1,30],day:30,rate:3600,amount:3200000,count:7,inc:true},
  {borrow:[2004,2,2],first:[2004,2,29],day:31,rate:6250,amount:2400000,count:7,inc:false},
];
const format=(n:bigint|number)=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
function schedule(spec:Loan,early:boolean){
  const rows:string[][]=[],P=BigInt(spec.amount),N=BigInt(spec.count), regular=P/N+(P%N>0n?1n:0n);
  let sumFee=0n,sumDays=0,balance=P, prior=ordinal(spec.borrow),[y,m,d]=spec.first;
  for(let ix=0;ix<spec.count;ix++){
    if(ix>0){if(++m>12){y++;m=1;} d=Math.min(spec.day,daysInMonth(y,m));}
    const j=ordinal([y,m,d]),days=j-prior+Number(ix===0&&spec.inc);
    const capital=ix===(early?0:spec.count-1)?P-(N-1n)*regular:regular;
    const fee=(balance*BigInt(days)*BigInt(spec.rate))/(365n*100000n);
    assert(capital>0n&&days>=1&&days<=31);
    balance-=capital; sumDays+=days;sumFee+=fee;
    assert(balance>=0n&&capital+fee<=999999999n);
    rows.push([String(ix+1),[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('/'),
      String(days),format(capital),format(fee),format(capital+fee),format(balance)]);
    prior=j;
  }
  assert.equal(balance,0n);
  assert(P+sumFee<=999999999n&&sumDays<=99999);
  rows.push(['合計','',String(sumDays),format(P),format(sumFee),format(P+sumFee),'']);
  return rows;
}
test('2005春午後問11は全128行・公式6欄・レコードの字幅を固定し、全解答群を条件と実例で識別する',()=>{
  assert.deepEqual(q11.original(),q11.definition.build([0]));assert.deepEqual(load(0).keys,[3,3,2,3,2,3]);
  for(const [i,spec] of calendar.entries()){
    const finalAnswerPart=q11.definition.build([i]).answerParts?.at(-1);
    assert.equal(finalAnswerPart?.id,'part-f');
    assert.equal(finalAnswerPart?.label,'設問2');
    const {groups,keys,q,lines}=load(i);
    assert.deepEqual(lines.map(line=>Number(line.trimStart().split(' ')[0])),Array.from({length:128},(_,j)=>j+1));
    for(const [num,expr] of [[27,'M-HENSAI-GAKU'],[49,'CD-GANKIN'],[54,'［a］'],[75,'［b］'],
      [83,'［c］'],[85,'［d］'],[86,'IF W-KAISU = CD-KAISU THEN'],[119,'［e］']] as const)assert(lines[num-1].includes(expr));
    assert(lines[26].includes('PIC ZZZ,ZZZ,ZZ9')&&lines[48].includes('PIC 9(11)'));
    const unique=(field:number,v:boolean[])=>assert.deepEqual(v.flatMap((c,index)=>c?[index]:[]),[keys[field]]);
    assert.deepEqual(groups[0],['CD-KAISU TIMES',...['<','=','>'].map(op=>'VARYING W-KAISU FROM 1 BY 1 UNTIL W-KAISU '+op+' CD-KAISU')]);
    const traversals=[Array(3).fill(0),[],[1,2],[1,2,3]];unique(0,traversals.map(t=>t.join()==='1,2,3'));
    assert.deepEqual(groups[1],['JDATE2 + JDATE1','JDATE2 - CD-SHOKAI-YMD','JDATE2 - JDATE1','JDATE2 - JDATE1 + 1','JDATE2 - W-HENSAI-YMD']);
    assert.deepEqual(groups[1],groups[2]);
    const j1=ordinal(spec.borrow)-ordinal([1601,1,1])+1,j2=ordinal(spec.first)-ordinal([1601,1,1])+1;
    const ymd=spec.first[0]*10000+spec.first[1]*100+spec.first[2];
    const dateValues=[j2+j1,j2-ymd,j2-j1,j2-j1+1,j2-ymd];
    unique(1,dateValues.map(v=>v===j2-j1+Number(spec.inc)));
    unique(2,dateValues.map(v=>v===j2-j1));
    assert.deepEqual(groups[3],['CD-GANKIN','W-ZANDAKA'].flatMap(cap=>['JDATE2','W-NISSU'].map(n=>cap+' * '+n+' * CD-NENRI / 100 / 365')));
    unique(3,groups[3].map(s=>s.startsWith('W-ZANDAKA * W-NISSU ')));
    assert.deepEqual(groups[4],['ADD 1 TO W-HENSAI-DD','ADD 1 TO W-HENSAI-YY','SUBTRACT 1 FROM W-HENSAI-DD','SUBTRACT 1 FROM W-HENSAI-MM']);
    // For the invalid date 20050229, only one candidate reaches the final valid day of the same month.
    unique(4,[[2005,2,30],[2006,2,29],[2005,2,28],[2005,1,29]].map(x=>x.join()==='2005,2,28'));
    const finals=groups[5].map((s,index)=>{
      assert(s.startsWith('IF ')&&s.endsWith(' THEN'));
      for(const rem of [0,1])for(const mode of [0,1])for(const at of [1,2,3]){
        const last=mode===0&&at===3,first=mode===1&&at===1;
        if([last,first,last&&first,last||first,rem!==0||last||first][index]!==Boolean(mode===0?at===3:at===1))return false;
      }
      return true;
    });
    const last='CD-HASUU = 0 AND W-KAISU = CD-KAISU',first='CD-HASUU = 1 AND W-KAISU = 1';
    assert.deepEqual(groups[5],[last,first,last+' AND '+first,last+' OR '+first,'W-AMARI NOT = 0 OR '+last+' OR '+first].map(s=>'IF '+s+' THEN')
      .map((s,index)=>index>1?s.replaceAll(' OR CD-HASUU',' OR\n   CD-HASUU').replace(' AND CD-HASUU',' AND\n   CD-HASUU'):s));
    unique(5,finals);
    assert(q.prompt.some(b=>b.type==='paragraph'&&b.text.includes('100,000,000円')&&b.text.includes('1円以上')));
  }
});
test('原紙の9回分を含む全返済表と合計を暦式・整数円で再計算し、上限420回の印字欄と端数が成立する',()=>{
  for(const [index,terms] of calendar.entries()){
    const {q}=load(index);
    for(const early of [false,true]){
      const table=q.prompt.find(b=>b.type==='table'&&b.caption.includes(early?'（初回調整）':'（最終回調整）'));
      assert(table?.type==='table');
      assert.deepEqual(table.rows,schedule(terms,early));
    }
  }
  const {q}=load(0), sheets=q.prompt.filter(b=>b.type==='table'&&b.caption.includes('出力例'));
  assert(sheets.every(sheet=>sheet.type==='table'&&sheet.rows.at(-1)?.join('/')==='合計//273/5,000,000/104,485/5,104,485/'));
  for(const n of [1,2,419,420])for(const early of [false,true]){
    const s=schedule({...calendar[0],amount:100000000,count:n,rate:20000},early);
    assert.equal(s.length,n+1);assert.equal(s.at(-2)?.at(-1),'0');
  }
});
