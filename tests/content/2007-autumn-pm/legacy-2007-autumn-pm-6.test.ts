import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { q6 } from '../../../src/core/generators/legacy-2007-autumn-pm-6';
import { patternPanels, patterns } from '../../../src/core/generators/legacy-2007-autumn-pm-6-model';

// Move each source element to its destination; the displayed C reads from source
// coordinates for each destination. Labels can also be unique per cell.
function scatter(source:string[],kind:number) {
  const h=source.length,w=source[0].length;
  const target=Array.from({length:kind<3?w:h},()=>Array<string>(kind<3?h:w).fill(''));
  for(let r=0;r<h;r++)for(let c=0;c<w;c++){
    const [row,col]=kind===1?[c,h-1-r]:kind===2?[w-1-c,r]:kind===3?[h-1-r,c]:[r,w-1-c];
    target[row][col]=source[r][c];
  }
  return target;
}
function banks(i:number) {
  const body=q6.definition.build([i]);
  return body.answerParts!.map((part,n)=>{
    assert.equal(part.id,'part-'+'abc'[n]);
    const options=part.choiceIds.map(id=>{
      const b=body.choices[Number(id.split('-').at(-1))-1][0];
      assert(b.type==='code');return b.text;
    });
    const key=body.partAnswers![n];assert(key.kind==='choice' && key.partId===part.id);
    return {options,index:part.choiceIds.indexOf(key.choiceId)};
  });
}
test('2007秋午後問6の各欄全候補を、行の入替条件と四変換の全座標から一意に決める',()=>{
  assert.deepEqual(q6.original(),q6.definition.build([0]));
  assert.deepEqual(Object.keys(q6.originalPageAlt()),['22','23','24','25']);
  assert.deepEqual(patterns[0],['######','#     ','#     ','#     ','###   ','#     ','#     ','#     ']);
  for(let n=0;n<4;n++){
    const fields=banks(n),h=patterns[n].length,w=patterns[n][0].length;
    assert.notEqual(w,h);assert(patterns[n].every(row=>row.length===w));
    assert.deepEqual(fields[0].options,['invtype == 1','invtype == 2','invtype == 3','invtype == 4','(invtype == 1) || (invtype == 2)','(invtype == 3) || (invtype == 4)']);
    function switches(k:number){return [k===1,k===2,k===3,k===4,k<3,k>=3];}
    assert.deepEqual(fields[0].options.flatMap((_,j)=>
      [1,2,3,4].every(k=>(n%2===0?switches(k)[j]:!switches(k)[j])===(k<3))?[j]:[]),[fields[0].index]);
    const options=['in[RSZ - i - 1][j]','in[RSZ - j - 1][i]','in[i][CSZ - j - 1]','in[i][RSZ - j - 1]','in[j][CSZ - i - 1]','in[j][RSZ - i - 1]'];
    const probes=Array.from({length:h},(_,r)=>Array.from({length:w},(_,c)=>String.fromCharCode(64+r*w+c)).join(''));
    for(const [slot,k] of [[1,2],[2,4]]){
      assert.deepEqual(fields[slot].options,options);
      const dest=scatter(probes,k);
      const good=options.flatMap((_,a)=>{
        for(let i=0;i<dest.length;i++) for(let j=0;j<dest[i].length;j++){
          const [r,c]=[[w-i-1,j],[w-j-1,i],[i,h-j-1],[i,w-j-1],[j,h-i-1],[j,w-i-1]][a];
          if(r<0||r>=h||c<0||c>=w||probes[r][c]!==dest[i][j])return [];
        }
        return [a];
      });
      assert.deepEqual(good,[fields[slot].index]);
    }
    for(const k of [1,2,3,4])assert.deepEqual(patternPanels(n)[k],scatter([...patterns[n]],k).map(row=>row.join('')));
    assert(q6.definition.build([n]).prompt.some(b=>b.type==='paragraph' && b.text.includes('原冊子p.24') && b.text.includes('RSZ')));
  }
  assert.deepEqual(banks(0).map(x=>x.index),[4,5,3]);
  for(const v of [4,-1,.5])assert.throws(()=>q6.definition.build([v]));
});
test('2007秋午後問6の掲載C17を各配列の列幅でコンパイルし、字間・改行を含む全出力を参照解と照合する',()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'opencbt-rotate-'));
  try{
    for(let i=0;i<4;i++){
      const body=q6.definition.build([i]),slots=banks(i);
      const b=body.prompt.find(x=>x.type==='code' && x.language==='c');
      assert(b?.type==='code' && b.text.includes('void invert(int, char[CSZ][RSZ]);') && b.text.includes('int main(void)'));
      const completed=b.text.replace(/［([abc])］/g,(_,name:string)=>{const s=slots['abc'.indexOf(name)];return s.options[s.index];});
      const file=path.join(dir,'pattern.c'), exe=path.join(dir,'pattern');writeFileSync(file,completed);
      const cc=spawnSync('cc',['-std=c17','-pedantic-errors','-Wall','-Werror',file,'-o',exe],{encoding:'utf8',timeout:10000});
      assert.equal(cc.status,0,cc.error?.message??cc.stderr);
      const run=spawnSync(exe,[],{encoding:'utf8',timeout:10000});assert.equal(run.status,0,run.error?.message??run.stderr);
      assert.equal(run.stdout,[1,2,3,4].flatMap(k=>scatter([...patterns[i]],k).map(row=>row.join(''))).join('\n')+'\n');
    }
  }finally{rmSync(dir,{recursive:true,force:true});}
});
