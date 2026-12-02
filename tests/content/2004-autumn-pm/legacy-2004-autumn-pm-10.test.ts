import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { q10 } from '../../../src/core/generators/legacy-2004-autumn-pm-10';
import { Legacy2004AutumnPm10Figure } from '../../../src/ui/Legacy2004AutumnPm10Figure';

type Instruction=[string,number];
function readForm(i:number) {
  const body=q10.definition.build([i]), parts: Record<string,string>={}, keys:string[]=[];
  for(const a of body.partAnswers!) {
    assert(a.kind==='choice');
    const p=body.answerParts!.find(p=>p.id===a.partId)!;
    keys.push('アイウエオカキクケコ'[p.choiceIds.indexOf(a.choiceId)]);
    const b=body.choices[Number(a.choiceId.split('-').at(-1))-1][0];assert(b.type==='code');parts[a.partId.slice(5)]=b.text;
  }
  const code=body.prompt.find(b=>b.type==='code'), t=body.prompt.find(b=>b.type==='table'&&b.caption.startsWith('図2'));
  assert(code?.type==='code'&&t?.type==='table');
  const ins: Instruction[]=t.rows.filter(r=>r[1]!=='\\0').map(r=>[r[1],Number(r[2])]);
  return {body, keys:keys.join(''), ins, program:code.text.replace(/\[([a-g])\]/g,(_,n:string)=>parts[n])};
}
// 展開木から反復本体を先に複製し、ベクトルを90度ずつ回して移動する。
function reference(seq:Instruction[]) {
  let pos=0;
  function expand():Instruction[] {
    const result:Instruction[]=[];
    while(pos<seq.length) {
      const [op,v]=seq[pos++];
      if(op==='}')break;
      if(op==='{') {const body=expand();for(let j=0;j<v;j++)result.push(...body);}
      else result.push([op,v]);
    }
    return result;
  }
  let x=400,y=300,ux=0,uy=-1;
  const lines:string[]=[];
  for(const [op,v] of expand()){
    if(op==='t'){for(let j=0;j<v%4;j++)[ux,uy]=[uy,-ux];}
    else {assert.equal(op,'f');const xx=x+ux*v,yy=y+uy*v;lines.push([x,y,xx,yy].join(' '));x=xx;y=yy;}
  }
  const dir=[[1,0],[0,-1],[-1,0],[0,1]].findIndex(([dx,dy])=>dx===ux&&dy===uy);
  lines.push('M '+[x,y,dir].join(' '));return lines;
}
test('七つの欄と六群を保ち、描画例の全ての座標と教材の回転値上限を解答前に示す',()=>{
  for(let i=0;i<4;i++){
    const {body,ins,keys}=readForm(i);
    assert.equal(keys,i%2?'アウクアオカウ':'アウアクオカウ');
    assert.deepEqual(body.answerParts!.map(p=>p.choiceIds.length),[5,7,10,10,5,6,6]);
    assert(body.prompt.some(p=>p.type==='paragraph'&&p.text.includes('INT_MAX−3')&&p.text.includes('すべてint')));
    const diagram=renderToStaticMarkup(createElement(Legacy2004AutumnPm10Figure,{values:[i+1],caption:'図3'}));
    const last=reference(ins).at(-1);assert(last);
    const [,x,y]=last.split(' ');
    assert(diagram.includes('('+x+', '+y+')')&&diagram.includes('上向き'));
    assert.equal(reference(ins).length,ins[0][1]*5+1);
  }
  assert.equal(q10.definition.sourceAnswer,readForm(0).keys);
});
test('各表示Cプログラムの描線と最終マーカを、入れ子を再帰展開する解法と照合する',()=>{
  const dir=mkdtempSync(join(tmpdir(),'fe-2004-autumn-pm10-'));
  try{for(let i=0;i<4;i++) {
    const {program,ins}=readForm(i);
    const source='#include <stdio.h>\n'+program+
      '\nvoid drawLine(int a,int b,int c,int d){printf("%d %d %d %d\\n",a,b,c,d);}\n'+
      'void eraseMarker(MARKER m){(void)m;} void paintMarker(MARKER m){(void)m;}\n'+
      'int main(void){int i=0;while(i<99&&scanf(" %c%d",&insts[i].code,&insts[i].val)==2)i++;execute();printf("M %d %d %d\\n",mark.x,mark.y,mark.dir);return 0;}\n';
    const file=join(dir,'mark.c'), exe=join(dir,'mark');
    writeFileSync(file,source);execFileSync(process.env.CC||'cc',['-std=c99','-Wall','-Wextra','-Werror',file,'-o',exe]);
    const cases:Instruction[][]=[ins,[],[['{',1],['f',-410],['t',0],['}',0]],
      [['t',2147483644],['f',3],['t',1],['f',4],['t',2],['f',5],['t',3],['f',-501]],
      [['{',2],['t',1],['{',3],['f',5],['}',0],['}',0],['f',0]]];
    for(const seq of cases){
      const out=execFileSync(exe,{input:seq.map(([op,v])=>op+' '+v).join('\n'),encoding:'utf8'});
      assert.deepEqual(out.trim().split('\n'),reference(seq));
    }
  }}finally {rmSync(dir,{recursive:true,force:true});}
});
