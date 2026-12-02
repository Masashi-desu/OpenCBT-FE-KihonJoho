import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { apiTitle, q8 } from '../../../src/core/generators/legacy-2006-autumn-pm-8';

function slots(i: number) {
  const body = q8.definition.build([i]);
  return body.answerParts!.map((part,at) => {
    assert.equal(part.id, 'part-'+'abcd'[at]);
    const answer = body.partAnswers![at];
    assert(answer.kind === 'choice' && answer.partId === part.id);
    const options = part.choiceIds.map(id => {
      const block = body.choices[Number(id.split('-').at(-1)) - 1][0];
      assert(block.type === 'code' && block.language === 'java');
      return block.text;
    });
    return { options, key: part.choiceIds.indexOf(answer.choiceId) };
  });
}
test('2006秋午後問8の4解答群・正答・編集箇所とMap資料を原冊子およびAPI仕様に照合する', () => {
  assert.deepEqual(q8.original(),q8.definition.build([0]));
  assert.deepEqual(Object.keys(q8.originalPageAlt()),['28','29','30']);
  const banks = [
    ['key == null || value == null','key == null && value == null','key != null || value != null','key != null && value != null'],
    ['key, key','key, value','value, key','value, value'],
    ['key','reverse.get(value)','reverse.put(value, key)','reverse.remove(value)'],
    ['map.put','put','putForce','reverse.put'],
  ];
  for (let i=0; i<4; i++) {
    const s=slots(i), body=q8.definition.build([i]), positive=i===1 || i===3;
    assert.deepEqual(s.map(x=>x.options),banks);
    const selector=s[0].options.flatMap((_,index) => {
      for (const k of [true,false]) for (const v of [true,false]) {
        const value=[k||v,k&&v,!k||!v,!k&&!v][index];
        if ((positive ? !value : value) !== (k||v)) return [];
      }
      return [index];
    });
    assert.deepEqual(selector,[s[0].key]);
    // With generic, unrelated K and V, reverse.put requires (V,K). C must delete reverse[v]
    // and return its old key. get leaves that entry; put replaces it without deleting it.
    // D must also repair the reverse map, terminate, and accept (K,V).
    assert.deepEqual(s.slice(1).map(x=>x.key),[2,3,1]);
    assert(body.prompt.some(b=>b.type==='paragraph' && b.text.includes('原冊子p.29') && b.text.includes('null検査')));
    const ctx=body.contexts?.[0]; assert(ctx && ctx.title===apiTitle);
    assert(ctx.blocks.some(b=>b.type==='table' && b.rows.some(row=>row[0].includes('containsKey'))));
  }
  for (const bad of [-1,4,1.5]) assert.throws(()=>q8.definition.build([bad]));
});

const probe = `import java.lang.reflect.Field;
import java.util.Map;
public class Probe {
    static void check(boolean ok) { if (!ok) throw new AssertionError(); }
    static final String[] keys={"A","B",null};
    static final Integer[] values={7,8,null};
    public static void main(String[] args) throws Exception {
        Field ref = UniqueMap.class.getDeclaredField("reverse");
        ref.setAccessible(true);
        for(int a=-1;a<2;a++) for(int b=-1;b<2;b++) {
            if(a>=0 && a==b) continue;
            for(int op=0;op<4;op++) for(int k=0;k<3;k++) for(int v=0;v<3;v++) {
                UniqueMap<String,Integer> m=new UniqueMap<String,Integer>();
                int[] expected={a,b};
                for(int h=0;h<2;h++) if(expected[h]>=0) m.put(keys[h],values[expected[h]]);
                int before=k<2 ? expected[k] : -1;
                Class<?> error=null;
                if(op<=1) {
                    if(k==2 || v==2) error=NullPointerException.class;
                    else {
                        int other=1-k;
                        if(expected[other]==v && op==0) error=IllegalArgumentException.class;
                        else {
                            if(expected[other]==v) expected[other]=-1;
                            expected[k]=v;
                        }
                    }
                } else if(op==2 && k<2) expected[k]=-1;
                try {
                    Integer answer=null;
                    String key=k==2 ? null : new String(keys[k]);
                    Integer value=v==2 ? null : new Integer(values[v].intValue());
                    if(op==0) answer=m.put(key,value);
                    if(op==1) m.putForce(key,value);
                    if(op==2) answer=m.remove(key);
                    if(op==3) answer=m.get(key);
                    check(error==null);
                    if(op!=1) check(answer==(before<0?null:values[before]));
                } catch(RuntimeException e) { check(e.getClass()==error); }
                Map<?,?> rev=(Map<?,?>)ref.get(m);
                int used=0;
                for(int h=0;h<2;h++) {
                    int w=expected[h];
                    check(java.util.Objects.equals(m.get(keys[h]),w<0?null:values[w]));
                    if(w>=0) { used++; check(keys[h].equals(rev.get(values[w]))); }
                }
                check(rev.size()==used);
            }
        }
    }
}`;

test('2006秋午後問8の表示Javaを全有効状態と操作で検算し、再登録・衝突・例外時の両辞書を確認する', () => {
  const dir=mkdtempSync(path.join(tmpdir(),'opencbt-uniquemap-'));
  try {
    writeFileSync(path.join(dir,'Probe.java'),probe);
    const compiled = new Set<string>();
    for(let i=0;i<4;i++){
      const body = q8.definition.build([i]), bank=slots(i);
      const listing=body.prompt.find(b=>b.type==='code' && b.text.startsWith('import java.util.Map;'));
      assert(listing?.type==='code');
      const filled=listing.text.replace(/［([abcd])］/g,(_,name:string)=>{
        const s=bank['abcd'.indexOf(name)];return s.options[s.key];
      });
      if(compiled.has(filled)) continue;
      compiled.add(filled);
      writeFileSync(path.join(dir,'UniqueMap.java'),filled);
      const cc=spawnSync('javac',['-J-Xmx96m','--release','8','-encoding','UTF-8','UniqueMap.java','Probe.java'],{cwd:dir,encoding:'utf8',timeout:20000});
      assert.equal(cc.status,0,cc.error?.message ?? cc.stderr);
      const run=spawnSync('java',['-Xmx48m','-cp',dir,'Probe'],{cwd:dir,encoding:'utf8',timeout:10000});
      assert.equal(run.status,0,run.error?.message ?? run.stderr);
    }
    assert.equal(compiled.size,2);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
