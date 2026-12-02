import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { autumn2004Pm1 as question } from '../../../src/core/generators/legacy-2004-autumn-pm-1';
import { Legacy2004AutumnPm1Figure } from '../../../src/ui/Legacy2004AutumnPm1Figure';

test('図2のDCTとFAT自身から削除チェーンをたどり、新しいチェーンを作って六つの行と照合する',()=>{
  for(let i=0;i<4;i++){
    const b=question.build([i]);
    const [dct,fat]=b.prompt.filter(p=>p.type==='table'&&p.caption.startsWith('図2'));
    assert(dct.type==='table'&&fat.type==='table');
    const stmt=b.prompt.find(p=>p.type==='paragraph'&&p.text.startsWith('設問1'));
    assert(stmt?.type==='paragraph');
    const m=stmt.text.match(/file(\d)を削除し、セクタ数が(\d)/);assert(m);
    const file=dct.rows.find(row=>row[1]==='file'+m[1]);assert(file);
    const links=[0,...fat.rows[0].map(Number)];
    let cursor=Number(file[6]), freed=0;
    while(cursor!==-1) {
      assert(cursor>0&&cursor<=10&&freed<10);
      const next=links[cursor];links[cursor]=0;cursor=next;freed++;
    }
    assert.equal(freed,Number(file[4]));
    let prev=-1;
    for(let j=0;j<Number(m[2]);j++) {
      let pos=1;while(links[pos]!==0)pos++;
      if(prev>0)links[prev]=pos;
      links[pos]=-1;prev=pos;
    }
    const actual=b.choices.slice(0,6).flatMap(([opt],j)=>{
      assert(opt.type==='table'&&opt.columns.length===10);
      return JSON.stringify(links.slice(1))===JSON.stringify(opt.rows[0].map(Number))?[j]:[];
    });
    const answer=b.partAnswers![0];assert(answer.kind==='choice');assert.deepEqual(actual.map(j=>b.answerParts![0].choiceIds[j]),[answer.choiceId]);
    if(i===0)assert.deepEqual(actual,[4]);
    const html=renderToStaticMarkup(createElement(Legacy2004AutumnPm1Figure,{caption:'階層',values:[0]}));
    for(const name of ['dir1','dir2','file1','file2','file3'])assert(html.includes('>'+name+'</text>'));
  }
});
test('二通りの移動先で名前を一意に保ち、移動先の同名ファイルだけを削除する',()=>{
  const body=question.build([0]);
  const picked=body.partAnswers!.slice(1).map(a=>{assert(a.kind==='choice');const item=body.choices[Number(a.choiceId.split('-').at(-1))-1][0];assert(item.type==='paragraph');return item.text;});
  assert.deepEqual(picked,['同じ名前のファイル','移動元のファイル','ファイルの削除']);
  assert(body.prompt.some(b=>b.type==='paragraph'&&b.text.includes('同名のサブディレクトリがない')));
  for(const collision of [false,true]) {
    const source={name:'file',parent:1,sector:2};
    const rows=[source,{name:collision?'file':'other',parent:4,sector:8}];
    const old=rows.findIndex(f=>f.parent===4&&f.name===source.name);
    if(old>=0)rows.splice(old,1);
    source.parent=4;
    assert.equal(rows.filter(r=>r.parent===4&&r.name==='file').length,1);
    assert.equal(rows.length,collision?1:2);
    assert.equal(source.sector,2);
  }
  assert.equal(question.sourceAnswer,'オオエク');
});
