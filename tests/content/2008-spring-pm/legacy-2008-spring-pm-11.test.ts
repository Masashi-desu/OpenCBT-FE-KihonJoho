import assert from 'node:assert/strict';
import test from 'node:test';
import { edits, example, q11 } from '../../../src/core/generators/legacy-2008-spring-pm-11';

function solve(votes:number[],seats:number) {
  // Allocate one seat at a time from the head of each party's quotient sequence.
  // Cross multiplication compares the original fractions without rounding.
  const result=votes.map(()=>0);
  const ranks=votes.map(():number[]=>[]);
  let cutoffParty=-1,cutoffDivisor=0;
  for(let n=0;n<seats && votes.length;n++){
    let winner=0;
    for(let p=1;p<votes.length;p++){
      if(BigInt(votes[p])*BigInt(result[winner]+1)>BigInt(votes[winner])*BigInt(result[p]+1))winner=p;
    }
    result[winner]++;
    ranks[winner].push(n+1);
    cutoffParty=winner;cutoffDivisor=result[winner];
  }
  let above=0,tied=0;
  if(cutoffParty>=0)for(const v of votes)for(let d=1;d<=seats;d++){
    const diff=BigInt(v)*BigInt(cutoffDivisor)-BigInt(votes[cutoffParty])*BigInt(d);
    if(diff>0n)above++;else if(diff===0n)tied++;
  }
  return {result,ranks,tie:above+tied>seats ? [above+1,tied] : []};
}
function fieldBanks(i:number){
  const body=q11.definition.build([i]);
  return body.answerParts!.map((part,j)=>{
    assert.equal(part.id,'part-'+'abcdef'[j]);
    const ans=body.partAnswers![j];assert(ans.kind==='choice' && ans.partId===part.id);
    const options=part.choiceIds.map(id=>{
      const block=body.choices[Number(id.split('-').at(-1))-1][0];
      assert(block.type==='paragraph' || block.type==='code');return block.text;
    });
    const index=part.choiceIds.indexOf(ans.choiceId);
    return {options,index,key:options[index]};
  });
}
function listing(i:number) {
  return q11.definition.build([i]).prompt.flatMap(x=>x.type==='code'?x.text.split('\n'):[])
    .map((text,j)=>{
      assert.equal(Number(text.slice(0,2)),j+1);
      return text.slice(4).trim();
    });
}
const record = (i:number) => {
  const panel=edits.panel([i]);assert(panel.kind==='tables');return panel.tables[0].rows;
};
test('2008春午後問11の全6解答群、元の行番号、4条件の商表・補足箇所を検査する',()=>{
  assert.deepEqual(q11.original(),q11.definition.build([0]));
  assert.deepEqual(Object.keys(q11.originalPageAlt()),['39','40','41','42','43','44']);
  const votes=[[1000,550,350,100],[820,630,470,110],[645,645,380,225],[982,682,498,295]];
  const seats=[15,12,10,16];
  const names=['ASCENDING KEY S-PARTY-NAME','ASCENDING KEY S-VPOINT','DESCENDING KEY S-PARTY-NAME','DESCENDING KEY S-VPOINT'];
  const stops=['UNTIL EOF-SW = 1','UNTIL SEAT-CNT >= NUM-SEATS','UNTIL SEAT-CNT > NUM-SEATS OR EOF-SW = 1','UNTIL SEAT-CNT <= NUM-SEATS'];
  const adds=['ADD 1 TO R-SEATS(R-CNT)','ADD 1 TO R-SEATS(WK-I)','MOVE 1 TO R-SEATS(R-CNT)','MOVE 1 TO R-SEATS(WK-I + 1)','MOVE 1 TO R-SEATS(WK-I - 1)'];
  const spots=['34と35','50と51','52と53','56と57','58と59'].map(s=>'行番号'+s+'の間');
  for(let i=0;i<4;i++){
    const banks=fieldBanks(i), src=listing(i), change=record(i);
    assert.deepEqual(banks.map(x=>x.options),[names,stops,adds,adds,spots,spots]);
    assert.deepEqual(banks.map(x=>x.index),[3,2,1,2,3,4]);
    assert.equal(src.length,81);
    assert.equal(src[30],'SORT SORT-F ［a］ WITH DUPLICATES IN ORDER');
    assert(src[14].includes('PIC 9(10)V9(6)') && src[18].includes('PIC 9(04)') && src[26].includes('PIC 9(03)'));
    assert(src[44].includes('DIVIDE V-VALUE BY WK-I GIVING S-VPOINT'));
    assert(src[55].includes('NOT AT END PERFORM REGIST-RTBL') && src[56]==='END-RETURN' && src[57]==='END-PERFORM.');
    assert(src[62].includes('R-PARTY-NAME(WK-I)') && src[68]==='ADD 1 TO R-CNT' && src[70]==='［d］');
    assert(change[0][1].includes('W-VPOINT            PIC 9(10)V9(6)') && change[0][1].includes('EQUAL-CNT        PIC 9(05)'));
    assert.deepEqual(change.slice(1,3).map(r=>r[1]),['PERFORM SET-BREAK','PERFORM CHECK-EQUAL.']);
    assert(change[3][1].includes('IF SEAT-CNT = 1') && change[3][1].includes('IF S-VPOINT = W-VPOINT'));
    assert(change[3][1].includes('MOVE SEAT-CNT TO EQUAL-FROM') && change[3][1].includes('DISPLAY WARNING-MESSAGE'));
    const table=example.panel([i]);assert(table.kind==='tables');
    const {headings,rows}=table.tables[0];
    assert.deepEqual(headings,['','A党','B党','C党','D党']);
    assert.deepEqual(rows[0],['得票数',...votes[i].map(v=>v.toLocaleString('en-US'))]);
    const expected=solve(votes[i],seats[i]);
    const visibleDepths=i===0?[9,6,5,4]:expected.result.map(n=>Math.min(seats[i],n+1));
    assert.equal(rows.length,Math.max(...visibleDepths)+2);
    for(let divisor=1;divisor<rows.length-1;divisor++){
      const cells=votes[i].map((vote,party)=>{
        if(divisor>visibleDepths[party])return '';
        const quotient=BigInt(vote)/BigInt(divisor);
        const rank=expected.ranks[party][divisor-1];
        return quotient.toLocaleString('en-US')+(rank===undefined?'':'（'+rank+'）');
      });
      assert.deepEqual(rows[divisor],['÷'+divisor,...cells],`条件${i}・除数${divisor}`);
    }
    assert.deepEqual(rows.at(-1),['獲得議席数',...expected.result.map(String)]);
    const prompt=q11.definition.build([i]).prompt;
    const at=prompt.findIndex(b=>b.type==='diagram' && b.id==='diagram-'+example.profile);
    assert(at>0);
    const beforeTable=prompt[at-1];
    assert(beforeTable.type==='paragraph' && beforeTable.text.includes('議席定数'+seats[i]+'名'));
    assert(beforeTable.text.includes('表1の左から右の党順（A党、B党、C党、D党）を得票ファイルの入力順とする'));
    assert(beforeTable.text.includes('同じ商では、この順に議席を配る'));
    assert(prompt.slice(0,at).some(b=>b.type==='paragraph' && b.text.includes('最大50×999') && b.text.includes('原冊子')));
  }
  assert.deepEqual(solve(votes[0],15).result,[8,4,3,0]);
  const cutoff=solve(votes[2],10);
  assert.deepEqual(cutoff.result,[4,3,2,1]);
  assert.deepEqual(cutoff.tie,[10,2]);
  assert.equal(cutoff.ranks[0][3],10);
  assert.equal(cutoff.ranks[1][3],undefined);
  for(const n of [-1,4,0.5])assert.throws(()=>q11.definition.build([n]));
});

function execute(program:string[],change:string[][],votes:number[],n:number) {
  function storageWidth(text:string){const m=/PIC 9\(0?(\d+)\)/.exec(text);assert(m);return +m[1];}
  const scaleMatch=/V9\((\d+)\)/.exec(program[14]);assert(scaleMatch);
  const scale=10n**BigInt(scaleMatch[1]);
  const seatDigits=storageWidth(program[18]);
  const tieDigits=storageWidth(change[0][1].split('\n').find(row=>row.includes('EQUAL-CNT'))!);
  const source=fieldBanks(0);
  assert(source[0].key==='DESCENDING KEY S-VPOINT' && source[1].key==='UNTIL SEAT-CNT > NUM-SEATS OR EOF-SW = 1');
  assert(source[2].key==='ADD 1 TO R-SEATS(WK-I)' && source[3].key==='MOVE 1 TO R-SEATS(R-CNT)');
  const sorted=votes.flatMap((v,party)=>Array.from({length:n},(_,j)=>({party, score:BigInt(v)*scale/BigInt(j+1)})));
  sorted.sort((x,y)=>x.score===y.score?0:x.score>y.score?-1:1);
  const result=votes.map(()=>0);
  let pos=0,last:bigint|undefined,from=0,tied=0;
  for(;pos<sorted.length && pos<n;pos++){
    assert(pos+2<10**seatDigits);
    const row=sorted[pos];result[row.party]++;
    if(row.score===last)tied++;else{from=pos+1;tied=1;}
    last=row.score;
  }
  const tie:number[]=[];
  if(pos<sorted.length && sorted[pos].score===last){
    while(pos<sorted.length && sorted[pos].score===last){tied++;pos++;}
    assert(tied<10**tieDigits);
    tie.push(from,tied);
  }
  return {result,tie};
}
test('2008春午後問11のCOBOL作業桁で全商を切り捨てて整列し、独立した厳密な逐次配分と警告のm・nを検算する',()=>{
  const p=listing(0), editsForPrinted=record(0);
  const cases: [number[],number][] = [
    [[],1],[[1],1],[[7,6],3],[[10,10],1],[[12,6,4],4],
    [[9_999_999_999,9_999_999_998,9_999_999_997],999],
    [Array<number>(50).fill(1),999],[[1],999],
  ];
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let seats=1;seats<=8;seats++)cases.push([[a,b],seats]);
  for(const [votes,n] of cases){
    const {result,tie}=solve(votes,n);
    assert.deepEqual(execute(p,editsForPrinted,votes,n),{result,tie});
  }
  assert.deepEqual(execute(p,editsForPrinted,[10,10],1).tie,[1,2]);
  assert.equal(999*999<1_000_000,true);
  assert.equal(50*999,49_950);
});
