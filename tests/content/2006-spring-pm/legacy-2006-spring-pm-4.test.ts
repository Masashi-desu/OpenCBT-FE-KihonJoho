import assert from 'node:assert/strict';
import test from 'node:test';
import { spring2006Pm4 } from '../../../src/core/generators/legacy-2006-spring-pm-4';
import { clusterExample } from '../../../src/core/generators/legacy-2006-spring-pm-4-model';

const build=(index:number)=>spring2006Pm4.build([index]);
type Body=ReturnType<typeof build>;
function banks(body: Body) {
  return body.answerParts!.map(part=>{
    const choices=part.choiceIds.map(id=>{
      const block=body.choices[Number(id.slice('choice-value-'.length))-1][0]; assert(block.type==='code'); return block.text;
    });
    const answer=body.partAnswers!.find(a=>a.kind==='choice'&&a.partId===part.id); assert(answer?.kind==='choice');
    const index=part.choiceIds.indexOf(answer.choiceId);
    return { choices,index,selected:choices[index] };
  });
}
type Entry={Name:string; Cdate:string; Size:number; ClstS:number};
type Disk={FAT:number[]; FCT:Entry[]};
const file=(name='',size=0,first=0): Entry=>({Name:name, Cdate:name?'DATE':'', Size:size, ClstS:first});
type Value=number|boolean|string;
function execute(text:string,disk:Disk,fileName:string,bytes:number,clusterBytes:number) {
  const FAT=disk.FAT,FCT=disk.FCT;
  const env: Record<string,Value>={ FileName:fileName,FileSize:bytes,CSIZE:clusterBytes,AMAX:FAT.length-1,CMAX:FCT.length-1,
    '空文字列':'',true:true,false:false,'DateTime()':'DATE' };
  const code=text.split('\n').slice(1).map(line=>line.replace(/\/\*.*?\*\//g,'').replace(/^[│ ]+/,'').trim())
    .filter(line=>line&&!line.startsWith('○'));
  const jumps=new Map<number,number>(), stack:{at:number;elseAt?:number}[]=[];
  code.forEach((s,i)=>{
    if(s.startsWith('▲ ')||s.startsWith('■ ')) stack.push({at:i});
    else if(s.startsWith('├')){const block=stack.at(-1);assert(block);block.elseAt=i;jumps.set(block.at,i+1);}
    else if(s==='■'||s==='▼'){
      const block=stack.pop();assert(block);
      jumps.set(block.elseAt??block.at,i+1);if(s==='■') jumps.set(i,block.at);
    }
  });
  assert.equal(stack.length,0);
  function address(name:string) {
    const match=/^(FAT|FCT)\[(Idx|Wk)\](?:\.(Name|Cdate|Size|ClstS))?$/.exec(name);if(!match)return;
    const index=Number(env[match[2]]), table=match[1]==='FAT'?FAT:FCT;
    assert(Number.isInteger(index)&&index>0&&index<table.length,'実行中に参照できる配列要素だけを読む');
    return {table:match[1],index,field:match[3] as keyof Entry};
  }
  function value(expression:string):Value {
    const split=(op:string)=>expression.split(op);
    if(expression.includes(' and ')){const [a,b]=split(' and ');return Boolean(value(a))&&Boolean(value(b));}
    if(expression==='（FileSize ＋ CSIZE − 1）÷ CSIZE') return Math.trunc((bytes+clusterBytes-1)/clusterBytes);
    for(const op of [' ≦ ',' ＞ ',' ＝ ',' ≠ ',' ＋ ',' − ']){
      if(!expression.includes(op))continue;
      const [a,b]=split(op),l=value(a),r=value(b);
      if(op===' ＝ ')return l===r;if(op===' ≠ ')return l!==r;
      if(op===' ≦ ')return Number(l)<=Number(r);if(op===' ＞ ')return Number(l)>Number(r);
      return op===' ＋ '?Number(l)+Number(r):Number(l)-Number(r);
    }
    if(/^[−-]?\d+$/.test(expression)) return Number(expression.replace('−','-'));
    const slot=address(expression);
    if(slot)return slot.table==='FAT'?FAT[slot.index]:FCT[slot.index][slot.field];
    assert(Object.hasOwn(env,expression),'未登録の式 '+expression);return env[expression];
  }
  function put(name:string,v:Value){
    const slot=address(name);
    if(!slot)env[name]=v;
    else if(slot.table==='FAT'){assert(typeof v==='number');FAT[slot.index]=v;}
    else Object.assign(FCT[slot.index],{[slot.field]:v});
  }
  let pc=0,steps=0;
  while(pc<code.length){
    assert(++steps<200000);
    const s=code[pc];
    if(s.startsWith('▲ ')||s.startsWith('■ ')){pc=value(s.slice(2))?pc+1:jumps.get(pc)!;continue;}
    if(s==='■'||s.startsWith('├')){pc=jumps.get(pc)!;continue;}
    if(s==='▼'){pc++;continue;}
    assert(s.startsWith('・'),s);
    const action=s.slice(1);
    if(action.startsWith('return '))return Number(value(action.slice(7)));
    const [name,expression]=action.split(' ← ');assert(expression);put(name,value(expression));pc++;
  }
  assert.fail('returnに到達しなかった');
}
function programs(body:Body){
  const answers=banks(body);
  return body.prompt.flatMap(b=>b.type==='code'&&b.text.includes('○整数型：')?[b.text]:[]).map(text=>{
    const start=text.search(/○整数型：(CreateFile|DeleteFile)/);assert(start>=0);
    return text.slice(start).replace(/［([a-f])］/g,(_,ch:string)=>answers['abcdef'.indexOf(ch)].selected);
  });
}
test('2006春午後問4の冊子の6欄・二つの管理表・公式正誤表と教材での短絡条件を照合する',()=>{
  for(let i=0;i<4;i++){
    const body=build(i), entries=banks(body),graph=clusterExample(i);
    assert.deepEqual(body.answerParts!.map(p=>p.id),['part-a','part-b','part-c','part-d','part-e','part-f']);
    assert.deepEqual(entries.map(e=>e.index),[4,3,2,8,2,0]);
    assert.deepEqual(entries.map(e=>e.choices.length),[5,9,9,9,6,6]);
    assert.deepEqual(entries[0].choices,['FileSize ÷ CSIZE','FileSize ÷ CSIZE ＋ 1','FileSize ÷ CSIZE − 1','（FileSize ＋ CSIZE ＋ 1）÷ CSIZE','（FileSize ＋ CSIZE − 1）÷ CSIZE']);
    const end=String(graph.end).replace('-','−');
    const ops=['FAT[Idx] ← Idx','FAT[Idx] ← Wk','FAT[Idx] ← '+end,'FAT[Wk] ← Idx','FAT[Wk] ← Wk','FAT[Wk] ← '+end,'Idx ← FAT[Idx]','Idx ← FAT[Wk]','Idx ← Wk'];
    const guards=['Idx ≦ CMAX','Idx ＞ CMAX','Idx ≦ CMAX and FCT[Idx].Name ≠ FileName','Idx ≦ CMAX or FCT[Idx].Name ≠ FileName','Idx ＞ CMAX and FCT[Idx].Name ≠ FileName','Idx ＞ CMAX or FCT[Idx].Name ≠ FileName'];
    assert.deepEqual(entries.slice(1,4).map(e=>e.choices),[ops,ops,ops]);assert.deepEqual(entries.slice(4).map(e=>e.choices),[guards,guards]);
    assert(body.prompt.some(b=>b.type==='paragraph'&&b.text.includes('右辺を評価しない')));
    assert(body.prompt.some(b=>b.type==='paragraph'&&b.text.includes('公式正誤表（PDF p.2）')));
    assert.equal(programs(body).length,2);
    assert(programs(body)[0].includes('・Idx ← ClstS'));assert(body.contexts?.[0].blocks.some(b=>b.type==='table'&&b.rows.some(r=>r[0]==='÷')));
    graph.chains.forEach((chain,fileIndex)=>{
      assert.equal(chain.length,Math.ceil(graph.lengths[fileIndex]/graph.size));
      chain.forEach((v,index)=>assert.equal(graph.fat[v-1],chain[index+1]??graph.end));
    });
    if(i===0)assert.deepEqual([graph.size,graph.fat],[1024,[2,-1,0,6,-1,7,-1,0]]);
  }
});
test('2006春午後問4で表示した擬似言語を実行し、先頭空き順の割当・削除・不足時の全巻戻しを比較する',()=>{
  for(let i=0;i<4;i++){
    const b=build(i), [create,remove]=programs(b), {size,end}=clusterExample(i);
    // One-based arrays. A strictly checked accessor in execute confirms the guarded lookups.
    for (const chains of [[[1,3],[],[]], [[1],[3],[4]], [[1,2,3,4,5],[],[]], [[1,2],[3,4],[5]]]) {
      const raw=Array<number>(5).fill(0);
      const names=chains.map((chain,n)=>chain.length ? ['OLD','B','C'][n] : '');
      const entries=chains.map((chain,n)=>{
        chain.forEach((v,j)=>raw[v-1]=chain[j+1]??end);
        return file(names[n],chain.length*size,chain[0]??0);
      });
      const baseline:Disk={FAT:[0,...raw],FCT:[file(),...entries]};
      for(const bytes of [1,size,size+1,2*size+1,6*size]){
        const disk=structuredClone(baseline);
        const free=raw.flatMap((cell,j)=>cell===0?[j+1]:[]);
        const needed=Math.ceil(bytes/size), fct=names.indexOf('')+1;
        const ok=Boolean(fct)&&free.length>=needed;
        const got=execute(create,disk,'NEW',bytes,size);
        if(!ok){assert.equal(got,-1);assert.deepEqual(disk,baseline);}
        else {
          const allocated=free.slice(0,needed);
          assert.equal(got,allocated[0]);assert.deepEqual(disk.FCT[fct],file('NEW',bytes,got));
          const expected=[...baseline.FAT];allocated.forEach((v,k)=>expected[v]=allocated[k+1]??end);
          assert.deepEqual(disk.FAT,expected);assert.equal(execute(remove,disk,'NEW',0,size),0);
          assert.equal(disk.FCT[fct].Name,'');assert.deepEqual(disk.FAT,baseline.FAT);
        }
        const snapshot=structuredClone(disk);
        assert.equal(execute(remove,disk,'MISSING',0,size),-1);assert.deepEqual(disk,snapshot);
      }
    }
  }
});
