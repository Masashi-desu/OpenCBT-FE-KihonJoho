import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { q12 } from '../../../src/core/generators/legacy-2004-autumn-pm-12';
import { Legacy2004AutumnPm12Figure } from '../../../src/ui/Legacy2004AutumnPm12Figure';

function read(i:number) {
  const b=q12.definition.build([i]),picked: string[]=[],keys:string[]=[];
  for (const a of b.partAnswers!) {
    assert(a.kind==='choice');const part=b.answerParts!.find(p=>p.id===a.partId)!;
    const choice=b.choices[Number(a.choiceId.split('-').at(-1))-1][0];
    assert(choice.type==='code'||choice.type==='paragraph');
    picked.push(choice.text);keys.push('アイウエ'[part.choiceIds.indexOf(a.choiceId)]);
  }
  return {b,picked,keys:keys.join('')};
}
// 次イベントで完了を処理し、同時刻までの着信をFIFOに積み、空いた担当へ割り当てる。
function replay(workers:number,durations:number[],interval:number) {
  let next=0;const fifo:number[]=[],end=Array(workers).fill(0) as number[];
  const calls:{ call:number; arrival:number; start:number; end:number; worker:number }[]=[];
  while(calls.length<durations.length){
    const t=Math.min(next<durations.length?next*interval:Infinity,...(fifo.length?end.filter(n=>n>0):[]));
    assert(Number.isFinite(t));
    for(let w=0;w<workers;w++)if(end[w]<=t)end[w]=0;
    if(next<durations.length&&next*interval===t)fifo.push(next++);
    while(fifo.length&&end.includes(0)) {
      const w=end.indexOf(0),j=fifo.shift()!;end[w]=t+durations[j];
      calls.push({call:j+1,arrival:j*interval,start:t,end:end[w],worker:w+1});
    }
  }
  return calls;
}
test('理想時計を使い、二人担当の待ち列と三人担当の観測時点を個別の全入力で検算する',()=>{
  const ordinary=replay(2,[130,100,150,90,110,140],60);
  assert.deepEqual(ordinary.map(c=>c.start-c.arrival),[0,0,10,0,30,0]);
  const svg=renderToStaticMarkup(createElement(Legacy2004AutumnPm12Figure,{caption:'通話',values:[0]}));
  for(const c of ordinary){
    assert(svg.includes('通話'+c.call));
    assert(svg.includes('x="'+(95+c.start)+'" y="'+(c.worker===1?80:130)+'" width="'+(c.end-c.start)+'"'));
  }
  const counts=new Set<number>();
  for(let i=0;i<4;i++){
    const {b,picked}=read(i),lines=b.prompt.filter(p=>p.type==='code');
    const spec=lines.find(b=>b.text.startsWith('new CallCenter'));assert(spec);
    const values=spec.text.match(/new CallCenter\((\d+), new long\[\]\{([0-9, ]+)\}, (\d+)\)/);assert(values);
    const stmt=b.prompt.find(p=>p.type==='paragraph'&&p.text.startsWith('設問2'));assert(stmt?.type==='paragraph');
    const times=stmt.text.match(/時間で(\d+)秒後（実時間で([\d.]+)秒後/);assert(times);
    assert.equal(Number(times[1]),10*Number(times[2]));
    const result=replay(Number(values[1]),values[2].split(',').map(Number),Number(values[3]));
    const active=result.filter(r=>r.start<=Number(times[1])&&r.end>Number(times[1])).length;
    assert.equal(Number(picked[6]),active);counts.add(active);
    const output=lines.find(b=>b.language==='text');
    assert.equal(output?.text,ordinary.map(r=>(r.start-r.arrival)+'(s)').join('\n'));
    assert(b.prompt.some(p=>p.type==='paragraph'&&p.text.includes('実行遅延')&&p.text.includes('終了時刻を除く')));
  }
  assert.deepEqual([...counts].sort(),[0,1,2,3]);
  assert.equal(read(0).keys,'ウエイエウアウ');assert.equal(q12.definition.sourceAnswer,read(0).keys);
});
test('全欄の真偽を時刻の差・モニタの対象・待機の真理値・取得ループ・四捨五入ごとに照合する',()=>{
  for(let i=0;i<4;i++){
    const {b,picked}=read(i);
    const rows=b.answerParts!.map(p=>p.choiceIds.map(id=>{
      const item=b.choices[Number(id.split('-').at(-1))-1][0];assert(item.type==='code'||item.type==='paragraph');return item.text;
    }));
    const outcomes=[
      ['nextCallTime - System.currentTimeMillis()'],['synchronized (waitingList)'],['&& running'],
      ['waitingList.wait()'],['while ((call = answer()) != null)'],['(elapsed + 50) / 100'],
    ];
    for(let col=0;col<6;col++)assert.deepEqual(rows[col].filter(v=>outcomes[col].includes(v)),[picked[col]]);
    const now=250, target=800, duration=40;
    assert.deepEqual([target,target-duration*100,target-now,now-target].map(x=>x===550),[false,false,true,false]);
    const bools=[false,true];
    for(const empty of bools)for(const running of bools){
      const alternatives=[empty&&!running,empty&&running,empty===!running,empty||running];
      assert.equal(alternatives[rows[2].indexOf(picked[2])],empty&&running);
    }
    const deltas=[0,49,50,51,99,100,149,150], offsets=[50,500,-50,-500];
    const correct=offsets.flatMap((k,n)=>deltas.every(d=>Math.trunc((d+k)/100)===Math.floor(d/100)+(d%100>=50?1:0))?[n]:[]);
    assert.deepEqual(correct,[rows[5].indexOf(picked[5])]);
    const program=b.prompt.filter(x=>x.type==='code').map(x=>x.text).join('\n');
    assert(program.includes('synchronized (waitingList)')&&program.includes('waitingList.remove(0)')&&program.includes('running = false;'));
  }

  // 全条件で設問1のプログラムは同一。Javaで実際にコンパイルし、4呼出しを取りこぼさず停止することを確認する。
  // 細かい実時間には依存せず、時刻に関する正答は上の仮想時計で別途検証する。
  const {b,picked}=read(0);
  const definitions = b.prompt.flatMap(block => block.type === 'code' && block.language === 'java' ? [block.text] : []);
  const work=mkdtempSync(join(tmpdir(),'fe-2004-autumn-pm12-'));
  try {
    for(const name of ['CallCenter','Call']) {
      const source=definitions.find(t=>t.includes('public class '+name+' {'));assert(source);
      writeFileSync(join(work,name+'.java'),source.replace(/\[([a-f])\]/g,(_,k:string)=>picked['abcdef'.indexOf(k)]));
    }
    writeFileSync(join(work,'VerifiedExample.java'),
      'public class VerifiedExample { public static void main(String[] args) { new CallCenter(2, new long[]{0,0,0,0},0); } }');
    execFileSync('javac',['-J-Xmx96m','-d',work,...['CallCenter.java','Call.java','VerifiedExample.java'].map(file=>join(work,file))],{timeout:30000,stdio:'pipe'});
    const lines=execFileSync('java',['-Xmx64m','-cp',work,'VerifiedExample'],{encoding:'utf8',timeout:15000}).trim().split('\n');
    assert.equal(lines.length,4);assert(lines.every(line=>/^\d+\(s\)$/.test(line)));
  }finally{rmSync(work,{recursive:true,force:true});}
});
