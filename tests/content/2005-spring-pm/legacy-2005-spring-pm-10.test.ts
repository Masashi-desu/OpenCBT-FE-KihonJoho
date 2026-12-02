import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { q10 } from '../../../src/core/generators/legacy-2005-spring-pm-10';

const costs=[[100,180,850,1650],[110,190,880,1700],[90,170,800,1500],[120,200,900,1750]];
const limits=[80,400,2000],steps=[20,40,200,400]; // quarter kilometres
function tariff(distance:number,prices:number[]){
  // Count the started blocks directly on the integer grid.
  let sum=0,position=0;
  for(let stage=0;position<distance;stage++){
    const cap=limits[stage]??distance;
    while(position<Math.min(cap,distance)){sum+=prices[stage];position+=steps[stage];}
  }
  return sum;
}
const lines=[[1,18,1,20,40,400],[20,60,1,319,1600,1],[2000,1,399,1],[17,3,60,320,1600,2000],[1,39998,1]];
function read(i:number) {
  const body=q10.definition.build([i]);
  const banks=body.answerParts!.map(field=>field.choiceIds.map(id=>{
    const b=body.choices[Number(id.split('-').at(-1))-1][0];assert(b.type==='code');return b.text;
  }));
  const keys=body.answerParts!.map(field=>{
    const key=body.partAnswers!.find(a=>a.kind==='choice'&&a.partId===field.id);assert(key?.kind==='choice');
    return field.choiceIds.indexOf(key.choiceId);
  });
  const programs=body.prompt.flatMap(b=>b.type==='code'?[b.text]:[]);
  return {body,banks,keys,main:programs.find(p=>p.startsWith('#include'))!,split:programs.find(p=>p.startsWith('if (idx0 < term_no'))!};
}
test('2005春午後問10は全候補を原式・第1駅からの累計・条件と添字の更新から独立に絞り、原解答エイウアイオに一致する',()=>{
  assert.deepEqual(q10.original(),q10.definition.build([0]));
  assert.deepEqual(read(0).keys,[3,1,2,0,1,4]);
  for(const [i,price] of costs.entries()){
    const {body,banks,keys,main}=read(i);
    assert.deepEqual(body.answerParts!.map(part=>part.id),['part-a','part-b','part-c','part-d','part-e','part-f']);
    assert.equal(body.answerParts!.at(-1)?.label,'設問2');
    assert.deepEqual(body.prompt.map(block=>block.type),read(0).body.prompt.map(block=>block.type));
    const example=body.prompt.find(block=>block.type==='list'&&block.items.every(item=>item.includes('ceil')));
    assert(example?.type==='list');
    assert.equal(example.items.length,[3,3,3,4][i]);
    assert(body.prompt.some(b=>b.type==='paragraph'&&b.text.includes('0.25 km')&&b.text.includes('10,000 km')));
    const table=body.prompt.find(b=>b.type==='table'&&b.caption==='距離運賃体系表');
    assert(table?.type==='table');assert.deepEqual(table.rows.map(row=>Number(row[3])),price);
    assert.equal(body.prompt.filter(b=>b.type==='diagram').length,2);
    const unique=(field:number,passed:boolean[])=>assert.deepEqual(passed.flatMap((v,j)=>v?[j]:[]),[keys[field]]);
    const pairs=[[0,1],[0,3],[2,4]];
    assert.deepEqual(banks[0],['+=','='].flatMap(op=>['idx0','idx0 - 1','idx1','idx1 - 1'].map(x=>'dist '+op+' dist_list['+x+']')));
    unique(0,banks[0].map((s,j)=>pairs.every(([a,b])=>s.includes('+=')&&[a,a-1,b,b-1][j%4]===b-1)));
    const negated=main.includes('!(［b］)');
    unique(1,banks[1].map(s=>{
      const parts=/^upper_limit (!=|==) 0 (&&|\|\|) dist (>|<=) \(double\)(upper_limit|lower_limit)$/.exec(s);assert(parts);
      return [[0,20],[20,100],[100,500],[500,0]].every(([lo,hi])=>[1,20,21,100,101,500,501].every(d=>{
        const finite=parts[1]==='!='?hi!==0:hi===0, bound=parts[4]==='lower_limit'?lo:hi;
        const distance=parts[3]==='>'?d>bound:d<=bound;
        const result=parts[2]==='&&'?finite&&distance:finite||distance;
        return (negated?!result:result)===(hi!==0&&d>hi);
      }));
    }));
    assert.deepEqual(banks[2],['((double)upper_limit - dist)','(dist - (double)lower_limit)','(double)(upper_limit - lower_limit)','(double)lower_limit','(double)upper_limit','dist']);
    assert.deepEqual(banks[2],banks[4]);
    for(const field of [2,4]){
      const cases=field===2?[[0,20,21],[20,100,110]]:[[20,100,41],[100,500,385],[500,0,510]];
      unique(field,banks[field].map((_,j)=>cases.every(([lo,hi,d])=>[hi-d,d-lo,hi-lo,lo,hi,d][j]===(field===2?hi-lo:d-lo))));
    }
    assert.deepEqual(banks[3],['++idx','--idx','idx','idx++','idx--','idx + 1','idx - 1']);
    unique(3,banks[3].map((_,j)=>[[1,1],[-1,-1],[0,0],[0,1],[0,-1],[1,0],[-1,0]][j].every(delta=>delta===1)));
    unique(5,banks[5].map(s=>{
      const fields=/^(idx0|idx1) == term_no( - 1| \+ 1)?$/.exec(s);assert(fields);
      return [1,2,3].every(k=>pairs.every(([start,end])=>{
        const v=fields[1]==='idx0'?start:end, offset=fields[2]===' - 1'?-1:fields[2]===' + 1'?1:0;
        return (v===k+offset)===(end===k);
      }));
    }));
  }
});
test('掲載C17運賃表を元の1社と設問2の2社で実行し、全区間・全境界駅を整数の四分の一kmを用いた参照と突き合わせる',()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'fare-'));
  try{
    for(const [i,prices] of costs.entries()){
      const {banks,keys,main,split}=read(i);
      let complete=main,transfer=split.replace('［f］',banks[5][keys[5]]);
      'abcde'.split('').forEach((f,j)=>{complete=complete.replace('［'+f+'］',banks[j][keys[j]]);});
      const start=complete.indexOf('void make_fare_table(int num'), end=complete.indexOf('\nint calc_fare(double dist,',start);
      const splitFunction=complete.slice(start,end).replace('void make_fare_table(int num','void split_table(int term_no, int num')
        .replace(/fare_table\[idx0\]\[idx1\] = fare_table\[idx1\]\[idx0\]\s*= calc_fare\(dist, cost_list\); \/\* α \*\//,transfer);
      assert(!splitFunction.includes('/* α */')&&splitFunction.includes('dist = 0.0;'));
      const expected:number[]=[], driver=['#include <stdio.h>','int main(void){',
        'COSTUNIT costs[] = {'+prices.map((p,j)=>'{'+[20,100,500,0][j]+','+[5,10,50,100][j]+','+p+'}').join(',')+'};'];
      for(const pathValues of lines){
        const n=pathValues.length+1,prefix=[0];pathValues.forEach(v=>prefix.push(prefix.at(-1)!+v));
        driver.push('{ double distances[]={'+pathValues.map(v=>String(v/4)).join(',')+'}; int matrix['+n+']['+n+']; int *rows['+n+'];',
          'for(int r=0;r<'+n+';r++) rows[r]=matrix[r];');
        for(let boundary=0;boundary<n-1;boundary++){
          driver.push(boundary?'split_table('+boundary+','+n+',distances,costs,rows);':'make_fare_table('+n+',distances,costs,rows);',
            'for(int a=0;a<'+n+';a++)for(int b=0;b<'+n+';b++)printf("%d\\n",rows[a][b]);');
          for(let a=0;a<n;a++)for(let b=0;b<n;b++){
            const [left,right]=[a,b].sort((x,y)=>x-y);
            expected.push(left<boundary&&boundary<right?
              tariff(prefix[boundary]-prefix[left],prices)+tariff(prefix[right]-prefix[boundary],prices):
              tariff(prefix[right]-prefix[left],prices));
          }
        }
        driver.push('}');
      }
      driver.push('return 0;','}');
      const file=path.join(dir,'fare.c'),bin=path.join(dir,'fare');
      writeFileSync(file,[complete,splitFunction,...driver].join('\n'));
      const compile=spawnSync('cc',['-std=c17','-pedantic-errors',file,'-lm','-o',bin],{encoding:'utf8',timeout:15000});
      assert.equal(compile.status,0,compile.stderr);
      const result=spawnSync(bin,[],{encoding:'utf8',timeout:5000});assert.equal(result.status,0,result.stderr);
      assert.deepEqual(result.stdout.trim().split('\n').map(Number),expected);
    }
  }finally{rmSync(dir,{recursive:true,force:true});}
});
