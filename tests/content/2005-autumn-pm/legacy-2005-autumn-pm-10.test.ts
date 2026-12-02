import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { q10, studentGraph } from '../../../src/core/generators/legacy-2005-autumn-pm-10';

const build = (i: number) => q10.definition.build([i]);
type Body = ReturnType<typeof build>;
function readKeys(body: Body) {
  return body.answerParts!.map(part => {
    const bank = part.choiceIds.map(id => {
      const block = body.choices[Number(id.slice('choice-value-'.length)) - 1][0];
      assert(block.type === 'code' || block.type === 'paragraph'); return block.text;
    });
    const a = body.partAnswers!.find(entry => entry.kind === 'choice' && entry.partId === part.id);
    assert(a?.kind === 'choice');
    const index = part.choiceIds.indexOf(a.choiceId);
    return { bank, index, selected: bank[index] };
  });
}
const conditionOptions = [
  'q != NULL && q->score < s', 'q != NULL && q->score > s',
  'q == NULL || q->score < s', 'q == NULL || q->score > s',
  'q->rNextCourse != NULL && q->rNextCourse->score < s', 'q->rNextCourse != NULL && q->rNextCourse->score > s',
  'q->rNextCourse == NULL || q->rNextCourse->score < s', 'q->rNextCourse == NULL || q->rNextCourse->score > s',
];
const sourceC = (body: Body) => body.prompt.flatMap(b => b.type === 'code' && b.language === 'c' ? [b.text] : []);
test('2005秋午後問10の原図と6欄の全解答群を照合し、先頭追加と整列条件を区別する', () => {
  assert.deepEqual(q10.original(), build(0));
  assert.deepEqual(Object.keys(q10.originalPageAlt()), ['40','41','42','43','44','45']);
  const original = readKeys(q10.original());
  assert.deepEqual(original.map(v => v.index), [3,3,6,3,2,5]);
  assert.deepEqual(original[0].bank, ['&p','&p++','NULL','p','p++']);
  assert.deepEqual(original[1].bank, ['&courseName','*courseName[courseKey]','courseName','courseName[courseKey]','p->rNextCourse->courseName']);
  assert.deepEqual(original[2].bank, ['&p->courseName, &p->score','&p->courseName, p->score','*p->courseName, *p->score',
    '*p->courseName, p->score','p->courseName, &p->score','p->courseName, *p->score','p->courseName, p->score']);
  assert.deepEqual(original[3].bank, ['科目キーの値が小さい科目ほど先に出力される。','科目キーの値が小さい科目ほど後に出力される。',
    '先に関数registで登録した科目ほど先に出力される。','先に関数registで登録した科目ほど後に出力される。',
    '履修者数の少ない科目ほど先に出力される。','履修者数の少ない科目ほど後に出力される。']);
  const values = [[38,75,47,71],[73,56,34,91],[19,82,38,75],[48,66,58,84]];
  for (let i = 0; i < 4; i++) {
    const body = build(i), k = readKeys(body);
    const recordTable = body.prompt.find(block => block.type === 'table' && block.caption.endsWith('record.txt'));
    assert(recordTable?.type === 'table');
    assert.deepEqual(recordTable.rows[3], ['…','…','…']);
    assert(recordTable.rows.every(row => row.length === recordTable.columns.length));
    assert.deepEqual(body.answerParts!.map(a => a.id), ['part-a','part-b','part-c','part-2','part-d','part-e']);
    assert.deepEqual(k.map(a => a.bank), [...original.slice(0,4).map(a => a.bank), conditionOptions, conditionOptions]);
    // Each item has a different operand or side effect. The assigned pointer remains linked, the
    // name is the chosen course's row, and printf needs the string pointer plus the promoted score.
    assert.deepEqual(k.slice(0, 3).map(x => x.selected), ['p','courseName[courseKey]','p->courseName, p->score']);
    const ascending = i === 1 || i === 2;
    assert.deepEqual(k.slice(3).map(x => x.index), [3, ascending ? 3 : 2, ascending ? 4 : 5]);
    assert(body.prompt.some(b => b.type === 'paragraph' &&
      b.text.includes('得点の' + (ascending ? '昇順' : '降順'))));
    const actual = body.prompt.find(b => b.type === 'diagram');
    assert(actual?.type === 'diagram' && actual.scene.kind === 'source_figure');
    assert.equal(actual.scene.profile, studentGraph.profile); assert.deepEqual(actual.scene.values, [i]);
    assert.deepEqual(studentGraph.panel([i]).scores, values[i]); assert.equal(actual.alt, studentGraph.alt([i]));
    assert(body.prompt.some(b => b.type === 'paragraph' && b.text.includes('原冊子p.43') && b.text.includes('1～20バイト')));
    const init = sourceC(body)[1];
    assert(init.includes('"%20s", courseName[courseKey]') && init.includes('"%20s", student[studentKey].studentName'));
  }
  for (const x of [-1,4,0.5]) assert.throws(() => build(x));
});
type Grade = { key: number; student: number; score: number };
const courseName = (i: number) => i === 1999 ? 'abcdefghijklmnopqrst' : 'C' + String(i);
const studentName = (i: number) => i === 14999 ? 'ABCDEFGHIJKLMNOPQRST' : 'S' + String(i);
function linkedSource(body: Body, edited: boolean) {
  const [header, funcs, alpha, beta] = sourceC(body);
  assert(header.startsWith('#include') && funcs.includes('/* α */') && alpha.includes('struct RECORD *q;') && beta.startsWith('q = '));
  const keys = new Map(body.answerParts!.map((part,i) => [part.id.slice(5), readKeys(body)[i].selected]));
  const sorted = edited ? funcs.split('\n').flatMap(line =>
    line.includes('/* α */') ? alpha.split('\n') :
    line.includes('/* β */') ? line.includes('p->rNextCourse') ? beta.split('\n') : [] : [line]).join('\n') : funcs;
  return header + '\n' + sorted.replace(/［([abcde])］/g, (_, label: string) => { const key = keys.get(label); assert(key); return key; })
    + '\nint main(void){init(); writeCourses(); return 0;}\n';
}
test('2005秋午後問10のCで登録順と得点順の全例を検算し、共有科目・空リスト・同点・20バイト名を保持する', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'opencbt-student-grades-')), cache = new Map<string,string>();
  try {
    writeFileSync(path.join(dir,'course.txt'),Array.from({length:2000},(_,i) => i+' '+courseName(i)).join('\n')+'\n');
    writeFileSync(path.join(dir,'student.txt'),Array.from({length:15000},(_,i) => i+' '+studentName(i)).join('\n')+'\n');
    for (let i = 0; i < 4; i++) {
      const body = build(i), ascending = i === 1 || i === 2, [a,b,c,d] = studentGraph.panel([i]).scores;
      const grades: Grade[] = [[1999,0,a],[1,14999,100],[2,0,b],[1,0,a],[3,0,c],[1999,14999,0],
        [0,0,d],[3,14999,100],[4,0,0],[5,0,100]].map(([key,student,score]) => ({key,student,score}));
      writeFileSync(path.join(dir,'record.txt'),grades.map(g => [g.key,g.student,g.score].join(' ')).join('\n')+'\n');
      for (const sorted of [false, true]) {
        const src = linkedSource(body, sorted); let exe = cache.get(src);
        if (!exe) {
          exe = path.join(dir,'exe'+cache.size); const file = path.join(dir,'main.c'); writeFileSync(file,src);
          const cc = spawnSync('cc', ['-std=c17','-pedantic-errors',file,'-o',exe],{ encoding:'utf8',timeout:10000 });
          assert.equal(cc.status,0,cc.error?.message ?? cc.stderr); cache.set(src,exe);
        }
        const run = spawnSync(exe,[],{cwd:dir,encoding:'utf8',timeout:10000});
        assert.equal(run.status,0,run.error?.message ?? run.stderr);
        const lines = readFileSync(path.join(dir,'output.txt'),'utf8').trimEnd().split('\n');
        assert.equal(lines.length,15000);
        for (const key of [0,1,14999]) {
          const [id,name,...pairs] = lines[key].trim().split(/\s+/); assert.equal(id,String(key).padStart(5,'0')); assert.equal(name,studentName(key));
          const expected = grades.filter(row => row.student===key).map(row => [courseName(row.key),String(row.score)].join('/'));
          const actual: string[] = [];
          for(let at=0;at<pairs.length;at+=2) actual.push(pairs[at]+'/'+pairs[at+1]);
          if(!sorted) assert.deepEqual(actual,expected.reverse());
          else {
            const scores = actual.map(row => Number(row.split('/')[1]));
            assert.deepEqual(scores,[...scores].sort((x,y)=>ascending?x-y:y-x));
            assert.deepEqual([...actual].sort(),expected.sort());
          }
        }
      }
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
