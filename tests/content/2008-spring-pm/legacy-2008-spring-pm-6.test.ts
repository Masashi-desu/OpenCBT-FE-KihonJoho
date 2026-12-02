import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { q6 } from '../../../src/core/generators/legacy-2008-spring-pm-6';
import { documentCases, markupExample } from '../../../src/core/generators/legacy-2008-spring-pm-6-model';

function fields(input: number) {
  const result=q6.definition.build([input]);
  return result.answerParts!.map((part,n)=>{
    assert.equal(part.id,'part-'+'abcd'[n]);
    const all=part.choiceIds.map(id=>{
      const b=result.choices[Number(id.split('-').at(-1))-1][0];
      assert(b.type==='code');
      return b.text;
    });
    const a=result.partAnswers![n];assert(a.kind==='choice' && a.partId===part.id);
    return {all,key:part.choiceIds.indexOf(a.choiceId)};
  });
}
function reference(text: string, marker: string, start: number) {
  const names=new Map<string,number>();
  // Match complete reference spans as a whole; ordinary text, including newlines, is retained.
  const escaped='\\x'+marker.charCodeAt(0).toString(16).padStart(2,'0');
  const expression=new RegExp(escaped+'([^'+escaped+'\\n]*)'+escaped,'g');
  const body=text.replace(expression,(_,title:string)=>{
    if(!names.has(title)) names.set(title,start+names.size);
    return '['+names.get(title)+']';
  });
  return body+'\n\nReferences\n'+[...names].map(([name,n])=>'['+n+'] '+name+'\n').join('');
}
test('2008春午後問6の図の各変換、4解答群の全候補と条件・終端処理を検査する', () => {
  assert.deepEqual(q6.original(),q6.definition.build([0]));
  assert.deepEqual(Object.keys(q6.originalPageAlt()),['22','23','24']);
  assert.equal(documentCases[0].maxLength,255); assert.equal(documentCases[0].maxTitles,50);
  for(const [i,v] of documentCases.entries()) {
    const f=fields(i), body=q6.definition.build([i]), drawing=markupExample(i);
    assert.deepEqual(f.map(x=>x.all),[
      ["ch == '\\0'","ch != '\\0'",'ch == MARK','ch != MARK','ref_num == 0','ref_num != 0'],
      ['ch','ref_name[i]','ref_name[i + 1]','ref_name[i - 1]','*ref_name'],
      ['i == 0','i != 0','i < ref_num','i >= ref_num','ref_num == 0'],
      ['i + ','ref_num + ','&i + ','&ref_num + '].map(x=>x+v.start),
    ]);
    const predicateMatches = f[0].all.flatMap((_,index)=>{
      for(const c of ['A',v.marker]) for(const size of [0,1]){
        const truth=[false,true,c===v.marker,c!==v.marker,size===0,size!==0][index];
        if((i%2===0?truth:!truth)!==(c!==v.marker))return [];
      }
      return [index];
    });
    assert.deepEqual(predicateMatches,[f[0].key]);
    const fresh=f[2].all.flatMap((_,index)=>{
      for(const count of [0,1,3]) for(let pos=0;pos<=count;pos++){
        const flag=[pos===0,pos!==0,pos<count,pos>=count,count===0][index];
        if(flag!==(pos===count))return [];
      }
      return [index];
    });
    assert.deepEqual(fresh,[f[2].key]);
    // b must replace precisely the delimiter of any length name. d must denote the integer
    // index of the matched row, not the number of names nor either counter's address.
    assert.equal(f[1].all[f[1].key],'ref_name[i]');assert.equal(f[3].all[f[3].key],'i + '+v.start);
    assert.equal(drawing.output+'\n',reference(drawing.input,v.marker,v.start));
    assert(body.prompt.some(b=>b.type==='diagram' && b.alt.includes(drawing.input) && b.alt.includes(drawing.output)));
    assert(body.prompt.some(b=>b.type==='paragraph' && b.text.includes('原冊子p.23') && b.text.includes('1文字1バイト')));
  }
  assert.deepEqual(fields(0).map(x=>x.key),[3,1,3,0]);
  for(const x of [-1,4,1.5]) assert.throws(()=>q6.definition.build([x]));
});

test('2008春午後問6に表示するCを符号あり／なしcharで実行し、末尾文字・最大資料数・最大長を独立検算する', () => {
  const dir=mkdtempSync(path.join(tmpdir(),'opencbt-refs-'));
  try {
    for(const [i,v] of documentCases.entries()){
      const slots=fields(i), b=q6.definition.build([i]);
      const src=b.prompt.flatMap(x=>x.type==='code'&&x.language==='c'?[x.text]:[]).join('\n')
        .replace(/［([abcd])］/g,(_,id:string)=>{const s=slots['abcd'.indexOf(id)];return s.all[s.key];});
      assert(src.includes('int ch, i, ref_num') && src.includes('fgetc(ifp)) != EOF'));
      const file=path.join(dir,'refs.c'), exe=path.join(dir,'refs');
      writeFileSync(file,src+'\nint main(void){markup_reference("in.txt","out.txt");return 0;}\n');
      const ref=(s:string)=>v.marker+s+v.marker;
      const max=Array.from({length:v.maxTitles},(_,n)=>'T'+String(n).padStart(3,'0')+'x'.repeat(v.maxLength-4));
      const documents=['','Z','line 1\nline 2',ref('Only'),ref('One')+ref('Two')+ref('One')+'!',
        v.input,max.map(ref).join(';')+ref(max[0])];
      for(const flag of ['-fsigned-char','-funsigned-char']){
        const cc=spawnSync('cc',['-std=c17','-pedantic-errors',flag,file,'-o',exe],{encoding:'utf8',timeout:10000});
        assert.equal(cc.status,0,cc.error?.message??cc.stderr);
        for(const document of documents){
          writeFileSync(path.join(dir,'in.txt'),document);
          const run=spawnSync(exe,[],{cwd:dir,encoding:'utf8',timeout:5000});
          assert.equal(run.status,0,run.error?.message??run.stderr);
          assert.equal(readFileSync(path.join(dir,'out.txt'),'utf8'),reference(document,v.marker,v.start));
        }
      }
    }
  } finally {rmSync(dir,{recursive:true,force:true});}
});
