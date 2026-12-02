import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { q6 } from '../../../src/core/generators/legacy-2005-spring-pm-6';

const letters='abcd', widths=new Map([['a',1],['b',2],['c',3],['d',4]]);
const cases:{words:string[];line:number;space:number}[]=[];
for(const line of [4,5,6,7,9])for(const gap of [1,2])
  for(const one of ['a','ba','d'])for(const two of ['b','ca','d'])for(const three of ['a','c','ab'])
    cases.push({words:[one,two,three,one],line,space:gap});
cases.push({words:[],line:5,space:1},{words:['d'],line:4,space:1});
const measure=(word:string)=>[...word].reduce((sum,ch)=>sum+widths.get(ch)!,0);
function reference(words:string[],line:number,space:number) {
  const lines:string[][]=[]; let pending:string[]=[];
  for(const word of words) {
    const trial=[...pending,word];
    if(pending.length && trial.map(measure).reduce((a,b)=>a+b,0)+space*(trial.length-1)>line){
      lines.push(pending);pending=[];
    }
    pending.push(word);
  }
  lines.push(pending);
  return lines.map(row=>row.join(' ')).join('\n')+'\n';
}
function apply(option:string,cur:number,w:number,s:number){
  const value:Record<string,number>={'cur_w += space_w':cur+s,'cur_w += str_w':cur+w,'cur_w = 0':0,
    'cur_w = space_w':s,'cur_w = space_w + str_w':s+w,'cur_w = str_w':w};
  assert(Object.hasOwn(value,option)); return value[option];
}
function candidate(b:string,c:string,{words,line,space}:typeof cases[number]){
  let cur=0, out='';
  for(const word of words){
    const w=measure(word);cur=apply(b,cur,w,space);
    if(cur===w){out+=word;continue;}
    cur+=space;
    if(cur<=line)out+=' '+word;
    else{cur=apply(c,cur,w,space);out+='\n'+word;}
  }
  return out+'\n';
}
function load(index:number) {
  const body=q6.definition.build([index]);
  const banks=body.answerParts!.map(part=>part.choiceIds.map(choice=>{
    const v=body.choices[Number(choice.split('-').at(-1))-1][0];assert(v.type==='code');return v.text;
  }));
  const keys=body.answerParts!.map(part=>{
    const key=body.partAnswers!.find(k=>k.kind==='choice'&&k.partId===part.id);assert(key?.kind==='choice');
    return part.choiceIds.indexOf(key.choiceId);
  });
  const block=body.prompt.find(b=>b.type==='code'&&b.text.startsWith('#include'));
  assert(block?.type==='code');
  return {body,banks,keys,source:block.text};
}
test('2005春午後問6の全欄をCの比較型、境界、改行後の残幅と270系列の独立した行組みで一意に決める',()=>{
  assert.deepEqual(q6.original(),q6.definition.build([0]));
  assert.deepEqual(load(0).keys,[3,1,5,1]);
  for(const index of [0,1,2,3]){
    const {body,banks,keys,source}=load(index);
    assert.deepEqual(banks[0],['idx <= line_w','idx < line_w','idx + 1 < line_w','str_list[idx] != NULL','str_list[idx] = NULL','str_list[idx] == NULL']);
    assert.deepEqual(banks[1],banks[2]);
    assert.deepEqual(banks[3],['*str != *char_list[idx].char_p','*str != char_list[idx].char_p','*str == *char_list[idx].char_p',
      '*str == char_list[idx].char_p','str != char_list[idx].char_p','str == char_list[idx].char_p']);
    const aCandidates=banks[0].flatMap((expression,i)=>{
      for(const len of [0,1,3,5])for(let step=0;step<=len;step++){
        const more=step<len;
        const check=[step<=4,step<4,step+1<4,more,false,!more][i];
        if(check!==more) return [];
      }
      return [expression];
    });
    assert.deepEqual(aCandidates,[banks[0][keys[0]]]);
    const fits=banks[1].flatMap(b=>banks[2].flatMap(c=>
      cases.every(r=>candidate(b,c,r)===reference(r.words,r.line,r.space))?[[b,c]]:[]));
    assert.deepEqual(fits,[[banks[1][keys[1]],banks[2][keys[2]]]]);
    const negated=source.includes('!(［d］)');
    const correctLookups=banks[3].filter(s=>{
      const operands=/^\*str (==|!=) char_list\[idx\]\.char_p$/.exec(s);
      if(!operands)return false;
      return [...letters].every(c=>[...letters].every(d=>{
        const predicate=operands[1]==='=='?c===d:c!==d;
        return (negated?!predicate:predicate)===(c!==d);
      }));
    });
    assert.deepEqual(correctLookups,[banks[3][keys[3]]]);
    assert(body.prompt.some(b=>b.type==='paragraph'&&b.text.includes('INT_MAX')&&b.text.includes('正のint')));
    assert(body.prompt.some(b=>b.type==='diagram'&&b.alt.includes('△は空白')));
  }
});
test('掲載するCプログラムをC17で実行し、行末・空入力・桁上限に近い字幅を独立逐語参照と照合する',()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'pm6-line-width-'));
  try {
    for(const index of [0,1,2,3]){
      const {banks,keys,source}=load(index);
      let code=source;
      keys.forEach((key,i)=>{code=code.replace('［'+'abcd'[i]+'］',banks[i][key]);});
      const invocations=cases.map(({words,line,space})=>
        '{ char *words[] = {'+[...words.map(s=>JSON.stringify(s)),'NULL'].join(',')+'}; print_string('+line+', words, chars, '+space+'); }');
      const driver=['#include <limits.h>','int main(void) {',"CHARPROF chars[]={{'d',4},{'a',1},{'c',3},{'b',2}};",
        ...invocations,"{ CHARPROF wide[]={{'x',INT_MAX/2-1}}; char *words[]={\"x\",\"x\",NULL}; print_string(INT_MAX/2,words,wide,1); }",
        'return 0;','}'].join('\n');
      const input=path.join(dir,'test.c'), binary=path.join(dir,'run');
      writeFileSync(input,code+'\n'+driver);
      const compiled=spawnSync('cc',['-std=c17','-pedantic-errors',input,'-o',binary],{encoding:'utf8',timeout:15000});
      assert.equal(compiled.status,0,compiled.stderr);
      const result=spawnSync(binary,[],{encoding:'utf8',timeout:5000});
      assert.equal(result.status,0,result.stderr);
      assert.equal(result.stdout,cases.map(c=>reference(c.words,c.line,c.space)).join('')+'x\nx\n');
    }
  } finally {rmSync(dir,{recursive:true,force:true});}
});
