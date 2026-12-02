import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { legacy2005SpringAm34Definition as structures, legacy2005SpringAm37Definition as java, legacy2005SpringAm38Definition as documents,
  legacy2005SpringAm64Definition as rsa, legacy2005SpringAm68Definition as vpn, legacy2005SpringAm72Definition as profits } from '../../../src/core/generators/legacy-2005-spring-am-supplement';
import type { GenerationDefinition } from '../../../src/core/generators/definition';
import { spring2005SupplementRenderers as drawings } from '../../../src/ui/Legacy2005SpringAmSupplementFigures';
import official from '../../fixtures/legacy-2005-spring-am-official-answers.json';
import type { Block } from '../../../src/core/types';

function render(block: Block) {
  assert(block.type === 'diagram' && block.scene.kind === 'source_figure');
  const scene = block.scene;
  const drawing = drawings.find(item => item.profile === scene.profile);
  assert(drawing);
  const markup = renderToStaticMarkup(createElement(drawing.component, { caption: block.caption, values: scene.values }));
  const title = markup.match(/<title id="([^"]+)">([^<]+)<\/title>/);
  const description = markup.match(/<desc id="([^"]+)">([^<]+)<\/desc>/);
  assert(title && description);
  assert.equal(title[2], block.caption);
  assert.equal(description[2], block.alt);
  assert.notEqual(title[1], description[1]);
  assert(markup.includes('aria-labelledby="' + title[1] + '"'));
  assert(markup.includes('aria-describedby="' + description[1] + '"'));
  return markup;
}

test('問34の4式を独立4装置の全稼働状態で評価し、原図の方式・数・ラベルを描画と照合する', () => {
  const expectedLabels = ['1−(1−A)²','1−(1−A)⁴','1−(1−A²)²','(1−(1−A)²)²'];
  for (let i=0; i<4; i++) {
    const body = structures.build([i]), stem = body.prompt[0];
    assert(stem.type==='paragraph');
    const formula = stem.text.match(/稼働率が(.+)で表される/)?.[1];
    assert(formula && expectedLabels.includes(formula));
    for (const t of [2,5,8]) {
      const counts = [0,0,0,0];
      for (let state=0;state<10000;state++) {
        const [a,b,c,d]=state.toString().padStart(4,'0').split('').map(v=>Number(v)<t);
        [a||b, a||b||c||d, (a&&b)||(c&&d), (a||b)&&(c||d)].forEach((ok,n) => { if(ok) counts[n]++; });
      }
      const failedOutcomes = 10 - t;
      const parallelPair = 100 - failedOutcomes ** 2;
      const targetCounts: number[] = [
        parallelPair * 100,
        10000 - failedOutcomes ** 4,
        10000 - (100 - t ** 2) ** 2,
        parallelPair ** 2,
      ];
      const expectedCount: number = targetCounts[expectedLabels.indexOf(formula)];
      const matchingChoices = counts.flatMap((count, index) => count === expectedCount ? [index] : []);
      assert.deepEqual(matchingChoices, [body.correctIndex]);
    }
    const html = body.choices.map(([b])=>render(b));
    assert.deepEqual(html.map(s=>(s.match(/>X<\/text>/g)??[]).length),[2,4,4,4]);
    assert(html[0].includes('2台のXを並列') && html[2].includes('直列につないだ枝') && html[3].includes('それらを直列'));
    assert(body.prompt.some(b => b.type==='paragraph' && b.text.includes('互いに独立')));
  }
  assert.equal(official.records[33].officialKey,structures.sourceAnswer);
  assert.equal(structures.build([0]).correctIndex,3);
});

type KnowledgeCase = readonly [condition: string, expectedRole: number, options?: readonly RegExp[]];

function checkKnowledge(def: GenerationDefinition, number: number, roles: readonly RegExp[], cases: readonly KnowledgeCase[]) {
  assert.equal(official.records[number-1].officialKey,def.sourceAnswer);
  assert.equal('アイウエ'[def.build([0]).correctIndex!],def.sourceAnswer);
  for (const [i,[condition,expected,descriptions=roles]] of cases.entries()) {
    const body=def.build([i]), labels=body.choices.map(([b])=>{ assert(b.type==='paragraph');return b.text; });
    assert(body.prompt.some(b=>b.type==='paragraph' && b.text.includes(condition)));
    assert(body.prompt.some(b=>b.type==='paragraph' && b.text.includes('教材で補った条件')));
    const classifications=labels.map(label=>{
      const matches=descriptions.flatMap((pattern,index)=>pattern.test(label)?[index]:[]);
      assert.equal(matches.length,1,label);
      return matches[0];
    });
    assert.deepEqual(classifications.slice().sort(),[0,1,2,3]);
    assert.deepEqual(classifications.flatMap((role,index)=>role===expected?[index]:[]),[body.correctIndex]);
  }
}
test('問37は対応ホストを要するJava、Smalltalkの統合環境、C++の由来、HTMLのリンクを区別する', () => {
  const roles=[/1970年代.*統合した対話環境/,/C with Classes.*クラスや継承/,/タグ.*リンク/,/仮想マシン.*アプレットを作成/];
  checkKnowledge(java,37,roles,[['Javaプラグイン',3],['Smalltalk',0],['Cとの完全な',1],['HTML 4.01',2]]);
});
test('問38はメタ言語・個別の文書型・データ操作・製品モデルの4役割を分ける', () => {
  checkKnowledge(documents,38,[/^DML$/,/^HTML$/,/^SGML$/,/^STEP$/],[
    ['メタ言語',2],['行を追加',0],['リンク先',1],['ISO 10303',3]]);
});
test('問64は署名の本人性・文書照合と受信者向けの機密性から公開鍵と秘密鍵の方向を特定する', () => {
  const roles=[/自分の公開鍵を使い、受信者が自分の秘密鍵/,/自分の秘密鍵で署名し、受信者が送信者の公開鍵で検証/,
    /受信者の公開鍵で暗号化し、受信者が自分の秘密鍵で復号/,/受信者の秘密鍵を使い、受信者が自分の公開鍵/];
  checkKnowledge(rsa,64,roles,[['真正な公開鍵',1],['受信者だけ',2],['受信文書',1],['文書の機密性',2]]);
});
test('問68は拠点認証と利用者認証、暗号化と完全性検証を区別する', () => {
  checkKnowledge(vpn,68,[/侵入の危険がなくなる/,/盗聴から守る機能はない/,/盗聴や改ざんを防止できない/,/トンネル認証だけで.*人を識別することはできない/],[
    ['個人ごとの資格情報を渡さない',3],
    ['固有な資格情報',0,[/成功した利用者を記録/,/機密性を提供できない/,/端末内のデータまで保護/,/各利用者を区別できない/]],
    ['回線途中',1,[/全端末の安全/,/回線上の第三者から保護/,/個人名を必ず特定/,/平文の鍵を取得/]],
    ['受信データの認証情報',2,[/全端末が同じ人/,/完全性を確認できない/,/改変を検知/,/全データを信頼/]]]);
});
test('問72は同一単価で商品を売る二社の費用・利益を表に起こし、図の傾き・単位変動費・各肢を照合する', () => {
  for (let i=0;i<4;i++) {
    const body=profits.build([i]);
    assert(body.prompt.some(b=>b.type==='paragraph'&& b.text.includes('同じ一定の販売単価')));
    const figure=body.prompt.find(b=>b.type==='diagram');
    assert(figure?.type==='diagram');
    const html=render(figure);
    const m=html.match(/A社では固定費(\d+)、B社では固定費(\d+).*売上高(\d+)の点/);
    assert(m);
    const [a,b,point]=m.slice(1).map(Number);
    assert(html.includes('収益・費用') && html.includes('損益分岐点'));
    for (const value of [a,b,point]) assert(html.includes('>'+value+'</text>'));
    const price=10, salesAtBreakEven=point/price;
    const unitA=(point-a)/salesAtBreakEven,unitB=(point-b)/salesAtBreakEven;
    const rows=(fixed:number,unit:number)=>Array.from({length:15},(_,n)=>n*price-fixed-n*unit);
    const resultA=rows(a,unitA),resultB=rows(b,unitB);
    assert.equal(resultA[salesAtBreakEven],0);
    assert.equal(resultB[salesAtBreakEven],0);
    const first=body.choices[0][0];
    assert(first.type==='paragraph');
    const premise=first.text.includes('少ないB社') ? b<a : b>a;
    const tests=[premise && resultB[12]>resultA[12], unitA<unitB && resultA[12]>resultB[12],
      unitA===unitB && a===b, resultA.every((v,j)=>v===resultB[j])];
    assert.deepEqual(tests.flatMap((ok,j)=>ok?[j]:[]),[body.correctIndex]);
    if(!i) assert.deepEqual([a,b,point,unitA,unitB,resultA[12],resultB[12]],[70,30,100,3,7,14,6]);
  }
  assert.equal(official.records[71].officialKey,profits.sourceAnswer);
});
