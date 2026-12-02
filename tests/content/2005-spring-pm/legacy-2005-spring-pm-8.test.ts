import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { q8 } from '../../../src/core/generators/legacy-2005-spring-pm-8';
function load(index:number) {
  const q=q8.definition.build([index]);
  const groups=q.answerParts!.map(part=>part.choiceIds.map(id=>{
    const block=q.choices[Number(id.split('-').at(-1))-1][0];assert(block.type==='code'||block.type==='paragraph');return block.text;
  }));
  const keys=q.answerParts!.map(part=>{
    const a=q.partAnswers!.find(x=>x.kind==='choice'&&x.partId===part.id);assert(a?.kind==='choice');return part.choiceIds.indexOf(a.choiceId);
  });
  const source=q.prompt.flatMap(b=>b.type==='code'&&b.language==='java'?[b.text]:[]);
  return {q,groups,keys,source};
}
test('Javaの参照代入、実体化可能なRunnable、表示する4矢印から公式ウエイと各条件の全3欄を独立に決める',()=>{
  assert.deepEqual(q8.original(),q8.definition.build([0])); assert.deepEqual(load(0).keys,[2,3,1]);
  for(const [i,[dx,dy]] of [[1,1],[-1,1],[-1,-1],[1,-1]].entries()){
    const {q,groups,keys,source}=load(i);
    assert.deepEqual(groups[0],['current = update(current)','current = update(point)','point = update(point)','update(current)','update(point)']);
    assert.deepEqual(groups[1],['new Motion(points[i])','new Point(points[i])','new Runnable(points[i])','new SimpleMotion(points[i])','points[i]']);
    assert.deepEqual(groups[2],['①','②','③','④'].map(v=>'矢印'+v+'のように進む。'));
    assert(source[2].includes('directionX = '+dx+', directionY = '+dy));
    const properSaves=groups[0].filter(s=>{
      let point='old',current=point;
      if(s.startsWith('point =')) point='new';
      if(s.startsWith('current =')) current='new';
      return current==='old'&&point==='new';
    });
    assert.deepEqual(properSaves,[groups[0][keys[0]]]);
    assert(source[1].includes('abstract class Motion implements Runnable')&&source[2].includes('class SimpleMotion extends Motion'));
    assert.deepEqual(groups[1].filter(s=>/^new SimpleMotion\(points\[i\]\)$/.test(s)),[groups[1][keys[1]]]);
    const first=[[ -1,1 ],[ 1,1 ],[ -1,-1 ],[1,-1]];
    assert.deepEqual(first.flatMap(([x,y],k)=>x===dx&&y===dy?[k]:[]),[keys[2]]);
    const diagrams=q.prompt.filter(b=>b.type==='diagram');
    assert.equal(diagrams.length,2);assert(diagrams[1].alt.includes('①は左上')&&diagrams[1].alt.includes('④は右下'));
    assert(q.prompt.some(b=>b.type==='paragraph'&&b.text.includes('1,073,741,823')&&b.text.includes('どちらの軸')));
  }
});
// Independent oracle: step one unit at a time, turning at the boundary before stepping.
// At very large distances, discard complete round trips with long arithmetic.
const tester=[
  'class Space {','  static int w,h,draws; static Point previous,erased;',
  '  static int getMaxX(){return w;} static int getMaxY(){return h;}',
  '  static void draw(Point p) { if(draws++==2) throw new Stop();',
  '    if(previous!=null && (previous!=erased || previous==p)) throw new AssertionError("draw/erase identity"); previous=p; }',
  '  static void erase(Point p){if(p!=previous) throw new AssertionError("erased wrong point"); erased=p;}',
  '  static class Stop extends RuntimeException {}','}',
  'public class Verify {',
  '  static long pos(long start,long sign,long distance,long bound){',
  '    long remaining=distance%(2L*bound);',
  '    if(remaining>10000){long unfolded=start+sign*remaining;long phase=Math.floorMod(unfolded,2L*bound);return Math.min(phase,2L*bound-phase);}',
  '    for(long i=0;i<remaining;i++){if(start==0)sign=1;if(start==bound)sign=-1;start+=sign;}return start;',
  '  }',
  '  static void verify(int w,int h,int x,int y,int v,int dx,int dy){',
  '    Space.w=w;Space.h=h;Point p=new Point(x,y,v);SimpleMotion m=new SimpleMotion(p);',
  '    for(int step=1;step<=15;step++){p=m.update(p);long distance=(long)v*step;',
  '      if(p.getX()!=pos(x,dx,distance,w)||p.getY()!=pos(y,dy,distance,h)||p.getSpeed()!=v)throw new AssertionError("reflection");}',
  '  }',
  '  public static void main(String[] args){int dx=Integer.parseInt(args[0]),dy=Integer.parseInt(args[1]);',
  '    for(int w=1;w<=6;w++)for(int h=1;h<=6;h++)for(int x=0;x<=w;x++)for(int y=0;y<=h;y++)',
  '      for(int v=1;v<=Math.min(w,h);v++)verify(w,h,x,y,v,dx,dy);',
  '    int maximum=Integer.MAX_VALUE/2; verify(maximum,maximum,maximum,0,maximum,dx,dy);',
  '    verify(200,100,10,20,3,dx,dy); verify(200,100,50,10,5,dx,dy); verify(200,100,150,60,2,dx,dy);',
  '    Space.w=200;Space.h=100;try {new SimpleMotion(new Point(10,20,3)).run();throw new AssertionError();}catch(Space.Stop end){}',
  '    if(Space.draws!=3||Space.erased!=Space.previous)throw new AssertionError("run");',
  '  }','}',
].join('\n');
test('掲載するJava3クラスをコンパイルし全境界・全開始方向・桁上限を逐次反射と比較し、runの消去先を実行確認する',()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'motion-'));
  try{
    writeFileSync(path.join(dir,'Verify.java'),tester);
    for(const [i,[dx,dy]] of [[1,1],[-1,1],[-1,-1],[1,-1]].entries()){
      const {groups,keys,source}=load(i);
      const names=['Point.java','Motion.java','SimpleMotion.java'];
      source.forEach((text,j)=>writeFileSync(path.join(dir,names[j]),text.replace('［a］',groups[0][keys[0]]).replace('［b］',groups[1][keys[1]])));
      const compiled=spawnSync('javac',['-J-Xmx96m','--release','8','-encoding','UTF-8',...names,'Verify.java'],{cwd:dir,encoding:'utf8',timeout:20000});
      assert.equal(compiled.status,0,compiled.stderr);
      const result=spawnSync('java',['-Xmx48m','-cp',dir,'Verify',String(dx),String(dy)],{cwd:dir,encoding:'utf8',timeout:10000});
      assert.equal(result.status,0,result.stderr);
    }
  }finally{rmSync(dir,{recursive:true,force:true});}
});
