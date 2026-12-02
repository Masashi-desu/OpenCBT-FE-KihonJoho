import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { q6 } from '../../../src/core/generators/legacy-2004-autumn-pm-6';

const keys='アイウエオカキク';
function binding(i:number) {
  const body=q6.definition.build([i]);
  const answerKeys:string[]=[], picked:Record<string,string>={};
  for(const a of body.partAnswers!) {
    assert(a.kind==='choice');
    const part=body.answerParts!.find(p=>p.id===a.partId)!;
    answerKeys.push(keys[part.choiceIds.indexOf(a.choiceId)]);
    const choice=body.choices[Number(a.choiceId.split('-').at(-1))-1][0];
    assert(choice.type==='code');
    picked[a.partId.replace('part-','')]=choice.text;
  }
  const src=body.prompt.find(b=>b.type==='code');
  assert(src?.type==='code');
  return {body, answerKeys:answerKeys.join(''), filled:src.text.replace(/\[([a-d])\]/g,(_,a:string)=>picked[a])};
}
test('公式四欄・解答前の配列条件・バイトの展開図を全入力で保持する',()=>{
  assert.equal(binding(0).answerKeys,'カイウク');
  assert.equal(q6.definition.sourceAnswer,'カイウク');
  const expected=[['Hi!','Hi%21'],['A/B','A%2FB'],['x+y','x%2By'],['7#Z','7%23Z']];
  for(const [i,[input,output]] of expected.entries()){
    const {body,answerKeys}=binding(i);
    assert.equal(answerKeys,i%2?'カウイク':'カイウク');
    assert(body.prompt.some(b=>b.type==='paragraph'&&b.text.includes('互いに重ならない')&&b.text.includes('終端')));
    assert.deepEqual(body.answerParts!.map(p=>p.choiceIds.length),[8,8,8,8]);
    const fig=body.prompt.find(b=>b.type==='table');assert(fig?.type==='table');
    assert.equal(fig.rows[0][0],'入力 '+input);assert.equal(fig.rows[1][0],'出力 '+output);
    assert.deepEqual(fig.rows[1].slice(1,-1).map(v=>v.split(' ')[0]).join(''),output);
    assert(fig.rows.every(row=>row.at(-1)!.includes('0x00')&&row.length===fig.columns.length));
  }
});
test('補完したCの全四形式を実行し、区分内の文字・終端・複数文字を独立した商と余りの変換と比較する',()=>{
  const work=mkdtempSync(join(tmpdir(),'fe-2004autumn6-'));
  const inputs=[...Array.from({length:95},(_,i)=>32+i),...Array.from({length:63},(_,i)=>161+i)];
  const sample=Buffer.from(inputs);
  const digits='0123456789ABCDEF';
  const reference=inputs.map(byte=>{const ch=String.fromCharCode(byte);return /[0-9a-zA-Z@*._-]/.test(ch)?ch:'%'+digits[Math.floor(byte/16)]+digits[byte%16];}).join('');
  try {
    for(let i=0;i<4;i++){
      const {filled}=binding(i);
      const program='#include <stdio.h>\n#include <string.h>\n'+filled+
        '\nint replaceChar(unsigned char v){ return !((v>=48&&v<=57)||(v>=65&&v<=90)||(v>=97&&v<=122)||v==64||v==42||v==45||v==46||v==95); }\n'+
        'int main(void){ unsigned char src[200]={0}, dest[601]={0}; size_t len=fread(src,1,sizeof(src)-1,stdin); src[len]=0; URLEncode(src,dest); fputs((const char*)dest,stdout); return 0; }\n';
      const c=join(work,'encode.c'),exe=join(work,'encode');
      writeFileSync(c,program);execFileSync(process.env.CC||'cc',['-std=c99','-Wall','-Wextra','-Werror',c,'-o',exe]);
      assert.equal(execFileSync(exe,{input:sample}).toString(),reference);
      assert.equal(execFileSync(exe,{input:Buffer.alloc(0)}).length,0);
    }
  }finally{rmSync(work,{recursive:true,force:true});}
});
