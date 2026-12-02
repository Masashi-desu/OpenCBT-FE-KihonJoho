import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readDistributionBundle } from '../../../scripts/distribution-files';
import { bindQuestion } from '../../../src/core/generation';
import { validateSourceFormat } from '../../../src/core/generation-formats';
import { spring2004Pm4 } from '../../../src/core/generators/legacy-2004-spring-pm-4';
import { schema } from '../../../src/core/validation';
import { Content } from '../../../src/ui/Content';
import { spring2004Pm4FigureRenderer } from '../../../src/ui/Legacy2004SpringPm4Figure';
const labels=(index:number)=>{
  const body=spring2004Pm4.build([index]), groups=body.answerParts!.map(part=>part.choiceIds.map(id=>{
    const b=body.choices[Number(id.split('-').at(-1))-1][0];assert(b.type==='code'||b.type==='paragraph');return b.text;
  })), keys=body.answerParts!.map(part=>{
    const answer=body.partAnswers!.find(v=>v.kind==='choice'&&v.partId===part.id);assert(answer?.kind==='choice');return part.choiceIds.indexOf(answer.choiceId);
  });
  return {body,groups,keys};
};
function expected(input:number[],size:number){
  return input.flatMap((_,i)=>i%size===0?input.slice(i,i+size).map((v,k)=>[v,i+k]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]):[]);
}
function trace(input:number[]){
  const data=input.map((v,k)=>[v,k]), passes=[];
  let seenShort=false;
  for(let size=2;size<=input.length;size*=2){
    let w=0;
    for(let first=0;first<input.length;first+=size){
      const half=size/2, right=first+half, end=first+size,tmp=data.slice(first,right);
      let a=0,b=right;
      while(a<half||b<end){
        if(b===end&&b===input.length)seenShort=true;
        const fromLeft=b===end||a<half&&b<end&&tmp[a][0]<=data[b][0];
        data[w++]=fromLeft?tmp[a++]:data[b++];
      }
    }
    const copy=data.map(row=>[...row]);
    assert.deepEqual(copy,expected(input,size));
    passes.push(copy);
  }
  return {passes,seenShort};
}
test('2004春午後問4の原図・欄・三つの処理追加位置を照合し、原問・全4条件でp.2の資料と短絡条件を示す',()=>{
  assert.deepEqual(labels(0).keys,[3,7,2,1,2]);
  const fixed=[47,33,68,55,74,89,25,10];
  for(const i of [0,1,2,3]){
    const {body}=labels(i);
    const ref=body.contexts![0];assert.deepEqual(ref.blocks.map(v=>v.type==='image'&&v.assetId),['asset-ipa-2004h16h-fe-pm-page-002']);
    assert.equal(ref.title,'共通に使用される擬似言語の記述形式');
    assert(body.prompt.some(b=>b.type==='paragraph'&&b.text.includes('左から評価')&&b.text.includes('右の項の評価を打ち切る')));
    const code=body.prompt.find(b=>b.type==='code'&&b.text.includes('○ mergeSort'));assert(code?.type==='code');
    assert.match(code.text,/■ span_idx ＜ size +← α/);assert.match(code.text,/［b］ +← β/);assert.match(code.text,/span_size × 2 +← γ/);
    assert.match(code.text,/and b_yet = true and\n.*temp\[a_idx − span_idx\] ≦ output\[b_idx\]/);
    const figure=body.prompt.find(b=>b.type==='diagram');assert(figure?.type==='diagram'&&figure.scene.kind==='source_figure');
    const svg=renderToStaticMarkup(createElement(spring2004Pm4FigureRenderer.component,{values:figure.scene.values,caption:figure.caption}));
    assert(svg.includes(figure.alt)&&svg.includes('<desc')&&svg.includes('role="img"'));
    if(i===0){
      assert(figure.alt.includes('入力データ：'+fixed.join('，')));
      for(const [j,pass] of trace(fixed).passes.entries())assert(figure.alt.includes((j+1)+'回目の併合：'+pass.map(x=>x[0]).join('，')));
    }
  }
});
test('全入力の併合回数・早期終了と全候補の唯一解を参照整列で照合し、空になった側を読まない安定併合を確認する',()=>{
  const vectors=[[2,1,4,3,8,7,6,5],[2,1,4,3,6,5,8,7],[4,2,3,1,8,7,6,5,12,11,10,9,16,15,14,13],[4,3,2,1]];
  const bundle = readDistributionBundle();
  const base = bundle.questions.find(question => question.id === 'question-template-source-2004h16h-fe-pm-4');
  assert(base);
  const template = bundle.templates.find(entry => entry.baseQuestionRef.questionId === base.id &&
    entry.baseQuestionRef.revision === base.revision);
  assert(template);
  for(const [index,vector] of vectors.entries()){
    const {groups,keys}=labels(index);
    const generated = bindQuestion(base, template, [index], 'merge-input-' + index, '2026-11-15T00:00:00Z');
    schema('question', generated);
    validateSourceFormat(generated, template);
    const input = generated.prompt.blocks.find(block => block.type === 'table' && block.caption === '入力データ');
    assert(input?.type === 'table');
    const indices = vector.map((_, i) => String(i));
    if (index === 2) {
      assert.deepEqual(input.columns, ['添字（左）', '値（左）', '添字（右）', '値（右）']);
      assert.equal(input.rows.length, 8);
      assert.deepEqual(input.rows.flatMap(([left, , right]) => [left, right]), indices);
      assert.deepEqual(input.rows.flatMap(([, left, , right]) => [Number(left), Number(right)]), vector);
    } else {
      assert.deepEqual(input.columns, indices);
      assert.deepEqual(input.rows, [vector.map(String)]);
    }
    if (index === 0) {
      assert.deepEqual(input, base.prompt.blocks.find(block => block.type === 'table' && block.caption === '入力データ'));
    }
    const html = renderToStaticMarkup(createElement(Content, { content: generated.prompt, bundle, assetUrls: {}, showAttribution: false }));
    assert(html.includes('<caption>入力データ</caption>'));
    const {passes}=trace(vector), ordered=passes.findIndex(row=>row.every((v,j)=>j===0||row[j-1][0]<=v[0]))+1;
    assert.deepEqual(groups[0],['a_yet = false and b_yet = false','a_yet = false or b_yet = false','a_yet = true and b_yet = true','a_yet = true or b_yet = true']);
    const okLoop=groups[0].map((_,k)=>[true,false].every(l=>[true,false].every(r=>[!l&&!r,!l||!r,l&&r,l||r][k]===(l||r))));
    assert.deepEqual(okLoop.flatMap((v,k)=>v?[k]:[]),[keys[0]]);
    assert.deepEqual(groups[1],['b_idx ← span_idx','b_idx ← span_idx + span_size','b_idx ← span_idx + span_size ÷ 2','b_idx ← span_idx + span_size × 2',
      'write_idx ← 1','write_idx ← a_idx + 1','write_idx ← b_idx + 1','write_idx ← write_idx + 1']);
    const assign=groups[1].flatMap((s,k)=>s.startsWith('write_idx ←')&&[[0,1,1],[1,1,3],[2,1,3]].every(([w,a,b])=>
      [1,a+1,b+1,w+1][k-4]===w+1)?[k]:[]);
    assert.deepEqual(assign,[keys[1]]);
    assert.deepEqual(groups[2].map(Number).filter(v=>v===passes.length),[Number(groups[2][keys[2]])]);
    assert.deepEqual(groups[3].map(Number).filter(v=>v===ordered),[Number(groups[3][keys[3]])]);
    const predicates=groups[4].map(s=>{
      // Only the previous and current output have definitely been emitted, including at the last cell.
      const m=/^output\[write_idx − 1\] (≦|＞) output\[write_idx\]$/.exec(s);
      return m&&[-1,0,1].every(c=>(m[1]==='＞'?c>0:c<=0)===(c>0));
    });
    assert.deepEqual(predicates.flatMap((yes,k)=>yes?[k]:[]),[keys[4]]);
  }
  assert(trace([2,1]).seenShort);
  for(let mask=0;mask<256;mask++)trace(Array.from({length:8},(_,i)=>(mask>>i)&1));
});
