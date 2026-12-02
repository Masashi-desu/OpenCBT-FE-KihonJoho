import assert from 'node:assert/strict';
import test from 'node:test';
import { spring2004Pm13 } from '../../../src/core/generators/legacy-2004-spring-pm-13';

function question(i:number){
  const body=spring2004Pm13.build([i]),parts=body.answerParts!;
  const rows=parts.map(part=>part.choiceIds.map(id=>{
    const b=body.choices[Number(id.split('-').at(-1))-1][0];assert(b.type==='code');return b.text;
  }));
  const keys=parts.map(part=>{
    const a=body.partAnswers!.find(b=>b.kind==='choice'&&b.partId===part.id);assert(a?.kind==='choice');return part.choiceIds.indexOf(a.choiceId);
  });
  const block=body.prompt.find(b=>b.type==='code');assert(block?.type==='code');assert.equal(block.language,'casl2');
  return {body,rows,keys,listing:block.text};
}
const names=['ADDRS','COMMA','SPACE','OUTLNG','OUTB'];
const addr:Record<string,number>={ADDRS:0x7000,COMMA:0x7001,SPACE:0x7002,OUTLNG:0x7003,OUTB:0x7020};
function execute(text:string,input:string,first:number){
  const r=[0x8080,0x7100,202,303,404,505,606,707],saved=[...r],mem=new Map<number,number>();
  const u16=(v:number)=>v&0xffff;
  const pWord=(address:number,value:number)=>{if(address<0||address>65535)throw Error('address');mem.set(address,u16(value));};
  const read=(address:number)=>{if(!mem.has(address))throw Error('Unallocated memory');return mem.get(address)!;};
  for(let i=0;i<input.length;i++)pWord(first+i,input.charCodeAt(i));
  pWord(r[1],first);pWord(r[1]+1,input.length);pWord(addr.COMMA,44);pWord(addr.SPACE,32);pWord(addr.OUTLNG,18);
  const lines=text.split('\n').map((s,i)=>{
    const prefix=Number(s.slice(0,2));assert.equal(prefix,i+1);
    const words=s.slice(4).split(';')[0].trim().split(/\s+/), labelled=['EDOUT','LOOP','RANK','SPACIN','MOVCHR','OUTPUT',...names].includes(words[0]);
    return {label:labelled?words.shift():undefined,op:words.shift()!,args:words.join('').split(',')};
  });
  const labels=new Map(lines.flatMap((l,i)=>l.label?[[l.label,i] as const]:[]));
  const register=(s:string)=>{if(!/^GR[0-7]$/.test(s))throw Error('register');return Number(s.slice(2));};
  const ea=(a:string,index?:string)=>u16((a in addr?addr[a]:Number(a))+(index?r[register(index)]:0));
  let pc=0,fr=0,steps=0,done=false,restored=false,out='';
  const frames:{pos:number,digit:string,gr0:number,gr2:number,gr3:number}[]=[];
  while(!done&&steps++<500){
    const i=pc++,{op,args:[x,y,z]}=lines[i];
    if(i===15)frames.push({pos:r[1],digit:String.fromCharCode(read(r[1])),gr0:r[0],gr2:r[2],gr3:r[3]});
    if(op==='START'||op==='RPUSH')continue;
    if(op==='LD'){const v=read(ea(y,z));r[register(x)]=v;fr=v===0?0:v&0x8000?-1:1;}
    else if(op==='LAD')r[register(x)]=ea(y,z);
    else if(op==='ST'){
      const loc=ea(y,z);if(loc!==addr.ADDRS&&(loc<addr.OUTB||loc>=addr.OUTB+18))throw Error('write outside work/output');
      pWord(loc,r[register(x)]);
    } else if(op==='ADDL'){r[register(x)]=u16(r[register(x)]+read(ea(y)));fr=r[register(x)]===0?0:1;}
    else if(op==='CPL')fr=Math.sign(r[register(x)]-read(ea(y,z)));
    else if(op==='SUBA'){r[register(x)]=u16(r[register(x)]-Number(y.slice(1)));const v=r[register(x)];fr=v===0?0:v&0x8000?-1:1;}
    else if(['JMI','JZE','JNZ','JUMP'].includes(op)){
      if(op==='JUMP'||(op==='JMI'&&fr<0)||(op==='JZE'&&fr===0)||(op==='JNZ'&&fr!==0)){
        assert(labels.has(x));pc=labels.get(x)!;
      }
    }else if(op==='OUT'){
      const n=read(ea(y));if(n!==18)throw Error('length');
      out=Array.from({length:n},(_,j)=>String.fromCharCode(read(ea(x)+j))).join('');
    }else if(op==='RPOP'){r.splice(1,7,...saved.slice(1));restored=true;}
    else if(op==='RET')done=true;
    else throw Error('unimplemented '+op);
  }
  if(!done||!restored)throw Error('no return');
  assert.deepEqual(r.slice(1),saved.slice(1));
  return {out,frames};
}
const expected=(s:string)=>s.replace(/\B(?=(\d{3})+(?!\d))/g,',').slice(-18).padStart(18,' ');
const fill=(text:string,parts:string[])=>text.replace(/［([a-d])］/g,(_,k:string)=>parts['abcd'.indexOf(k)]);
test('2004 spring PM13 interprets all 33 lines and checks every code candidate on independent formatted strings and address boundaries',()=>{
  const {rows,keys,listing}=question(0);
  assert.equal(listing.split('\n').length,33);assert.deepEqual(keys,[1,2,1,4,7,3,1]);
  const selected=rows.slice(0,4).map((bank,i)=>bank[keys[i]]);
  const samples=['0','007','0000','100099','12345678901234','123456789012345','1234567890123456','0030010030010030010'];
  for(const digits of samples)for(const first of [1,0x1234,65536-digits.length]){
    assert.equal(execute(fill(listing,selected),digits,first).out,expected(digits));
  }
  // Original code wraps address zero to FFFF when checking for leading spaces.
  assert.throws(()=>execute(fill(listing,selected),'0',0),/Unallocated memory/);
  for(let slot=0;slot<4;slot++){
    const valid=rows[slot].flatMap((candidate,i)=>{
      const changed=[...selected];changed[slot]=candidate;
      try{return samples.every(s=>execute(fill(listing,changed),s,0x1234).out===expected(s))?[i]:[];}catch{return [];}
    });
    assert.deepEqual(valid,[keys[slot]],'blank '+'abcd'[slot]);
  }
});
test('2004 spring PM13 checks each displayed trace and accompanying CASL pages on all four editions',()=>{
  for(let i=0;i<4;i++){
    const {body,rows,keys,listing}=question(i);
    const prompt=body.prompt.flatMap(b=>b.type==='paragraph'?[b.text]:[]).join('\n');
    const match=/入力文字列を「(\d+)」.+内容が「(\d)」/.exec(prompt);assert(match);
    const [_,digits,at]=match;void _;
    const selected=rows.slice(0,4).map((bank,j)=>bank[keys[j]]);
    const run=execute(fill(listing,selected),digits,0x6100);assert.equal(run.out,expected(digits));
    const frames=run.frames.filter(frame=>frame.digit===at);assert.equal(frames.length,1);
    const frame=frames[0];assert.equal(frame.pos,0x6100+digits.indexOf(at));
    for(const [slot,val] of [[4,frame.gr0],[5,frame.gr2],[6,frame.gr3]]){
      assert.deepEqual(rows[slot].flatMap((opt,j)=>parseInt(opt.slice(1),16)===val?[j]:[]),[keys[slot]]);
    }
    const examples=body.prompt.find(b=>b.type==='table'&&b.caption?.includes('△'));assert(examples?.type==='table');
    for(const [input,formatted] of examples.rows)assert.equal(formatted,expected(input).replaceAll(' ','△'));
    const assets=body.contexts!.flatMap(c=>c.blocks.flatMap(b=>b.type==='image'?[b.assetId]:[]));
    assert.deepEqual(assets,[60,61,62,63,64,65].map(page=>'asset-ipa-2004h16h-fe-pm-page-0'+page+(page===62?'-casl-excerpt':'')));
    assert.deepEqual(assets,spring2004Pm13.fixedReferenceAssetIds);
    assert.match(prompt,/先頭番地は1以上/);
  }
});
