import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spring2004Pm10 } from '../../../src/core/generators/legacy-2004-spring-pm-10';

function actual(index:number){
  const body=spring2004Pm10.build([index]),parts=body.answerParts!;
  const rows=parts.map(part=>part.choiceIds.map(id=>{
    const block=body.choices[Number(id.split('-').at(-1))-1][0];
    assert(block.type==='code');return block.text;
  }));
  const keys=parts.map(part=>{
    const answer=body.partAnswers!.find(a=>a.kind==='choice'&&a.partId===part.id);
    assert(answer?.kind==='choice');return part.choiceIds.indexOf(answer.choiceId);
  });
  const code=body.prompt.flatMap(b=>b.type==='code'?[b.text]:[]);
  assert.equal(code.length,4);return {body,rows,keys,code};
}
const preprocess=(source:string)=>source.replace(/\\\n/g,'');
function scan(source:string){
  // Match literal tokens atomically; a block comment contributes no bytes to the displayed result.
  const tokens=source.match(/"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\/\*[\s\S]*?\*\/|[\s\S]/g)??[];
  return tokens.filter(token=>!token.startsWith('/*')).join('');
}
test('2004 spring PM10 checks each candidate in every flag state with its own three-mode truth table',()=>{
  for(let i=0;i<4;i++){
    const {rows,keys,body,code}=actual(i);
    assert.equal(body.answerParts!.length,6);
    assert.deepEqual(keys,[[2,3,0,1][i],4,2,6,3,0]);
    assert.deepEqual(rows[1],['!quote1','!quote2','(!quote1 || !quote2)','(!quote1 && !quote2)','(quote1 || quote2)','(quote1 && quote2)']);
    assert.deepEqual(rows[2],['c_mode = !c_mode','c_mode = quote1 && quote2','quote1 = !quote1','quote1 = !quote2',
      'quote1 = quote2','quote2 = !quote1','quote2 = !quote2','quote2 = quote1']);
    assert.deepEqual(rows[1],rows[4]);assert.deepEqual(rows[2],rows[3]);assert.deepEqual(rows[3],rows[5]);
    const states=[[false,false],[true,false],[false,true]];
    const fn=[(x:boolean)=>!x,(_:boolean,y:boolean)=>!y,(x:boolean,y:boolean)=>!x||!y,(x:boolean,y:boolean)=>!x&&!y,
      (x:boolean,y:boolean)=>x||y,(x:boolean,y:boolean)=>x&&y];
    for(const [field,expected] of [[1,[false,true,true]],[4,[true,false,false]]] as const){
      const fits=fn.flatMap((call,k)=>states.every(([x,y],s)=>call(x,y)===expected[s])?[k]:[]);
      assert.deepEqual(fits,[keys[field]]);
    }
    type Flags=[boolean,boolean,boolean];
    const names=['c_mode','quote1','quote2'];
    const apply=(text:string,old:Flags)=>{
      const [name,rhs]=text.split(' = '),out=[...old];
      out[names.indexOf(name)]=rhs.includes('&&')?old[1]&&old[2]:rhs.startsWith('!')?!old[names.indexOf(rhs.slice(1))]:old[names.indexOf(rhs)];
      return out;
    };
    for(const [field,slot] of [[2,1],[3,2],[5,0]]){
      const fits=rows[field].flatMap((s,k)=>[false,true].every(start=>{
        const before:Flags=[false,false,false];before[slot]=start;
        return apply(s,before).every((bit,j)=>bit===(j===slot?!before[j]:before[j]));
      })?[k]:[]);
      assert.deepEqual(fits,[keys[field]]);
    }
    const prompt=body.prompt.flatMap(b=>b.type==='paragraph'?[b.text]:[]).join('');assert.match(prompt,/先に連結/);
    for(const mark of ["=","(","/","'","<",">",")","!","-"])assert(prompt.includes('??'+mark));
    assert.equal(scan(code[0]),code[1]);assert.deepEqual([...code[3].matchAll(/［([a-e])］/g)].map(m=>m[1]),['a','b','c','d','e','e']);
  }
});
test('2004 spring PM10 runs the displayed C programs on all answer groups, line splices, quotes and consecutive asterisks',()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'fe-2004-pm10-'));
  try{
    const {code,rows,keys}=actual(0);
    function compile(name:string,source:string){
      const file=path.join(dir,name+'.c'),exe=path.join(dir,name);writeFileSync(file,source);
      const built=spawnSync('cc',['-std=c17','-pedantic-errors',file,'-o',exe],{encoding:'utf8'});
      assert.equal(built.status,0,built.stderr);return exe;
    }
    const guardedFirst=code[2].replace('#include <stdio.h>','#include <stdio.h>\n#include <stdlib.h>\n'+
      'static int bounded(void) { static int ends; int c=fgetc(stdin); if(c==EOF && ++ends>1) exit(77); return c; }\n#undef getchar\n#define getchar bounded');
    const first=compile('simple',guardedFirst);
    const filled=code[3].replace(/［([a-e])］/g,(_,name:string)=>{
      const slot=1+'abcde'.indexOf(name);return rows[slot][keys[slot]];
    });
    const second=compile('modes',filled);
    for(let i=0;i<4;i++){
      const {rows,keys,code}=actual(i);
      const context=(snippet:string)=>'#include <stdio.h>\nint main(void) { int c=0;\n'+snippet+
        (snippet.startsWith('if')?' }\n':'\n')+'return 0; }\n';
      const bad=rows[0].flatMap((snippet,k)=>{
        const input=context(snippet);
        const simple=spawnSync(first,{input,encoding:'utf8',timeout:2000});
        assert(!simple.error);assert([0,77].includes(simple.status!));
        const repaired=spawnSync(second,{input,encoding:'utf8',timeout:2000});
        assert.equal(repaired.status,0);assert.equal(repaired.stdout,scan(input));
        return simple.status!==0||simple.stdout!==scan(input)?[k]:[];
      });
      assert.deepEqual(bad,[keys[0]]);
      const physical=['int x;/\\','* one **/ int y;\n'].join('\n');
      for(const raw of [physical,code[0]+'\n','/* **/\\n'.replace('\\n','\n'),
        String.raw`char c='\''; char *s="x\\y\"/*not a comment*/"; /**/`+'\n']){
        const input=preprocess(raw);
        const got=spawnSync(second,{input,encoding:'utf8',timeout:2000});assert.equal(got.status,0);assert.equal(got.stdout,scan(input));
      }
      if(i===0){
        const unspliced=spawnSync(second,{input:physical,encoding:'utf8',timeout:2000});
        assert.notEqual(unspliced.stdout,scan(preprocess(physical)));
      }
    }
  }finally{rmSync(dir,{recursive:true,force:true});}
});
