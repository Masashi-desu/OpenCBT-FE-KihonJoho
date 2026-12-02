import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { GeneratedBody } from '../../../src/core/generators/definition';
import { spring2004Pm6 } from '../../../src/core/generators/legacy-2004-spring-pm-6';

type Point = readonly [number, number];
const paper = [[10,50], [50,10], [50,100], [100,50]] as const;
const cases: readonly (readonly Point[])[] = [
  paper, [[10,20], [50,20], [31,25]],
  [[44,42], [40,40], [48,40], [44,40], [43,41]], [[10,10], [30,30], [20,20]],
];
const shared = ['*cx','*cy','dist','distance( pt_x[0], pt_y[0], *cx, *cy )',
  'distance( pt_x[0], pt_y[0], xsv, ysv )','maxdist','pt_x[0]','pt_y[0]'];
const stop = ['distance( pt_x[k], pt_y[k], *cx, *cy )','distance( pt_x[k], pt_y[k], xsv, ysv )',
  'distance( xsv, ysv, *cx, *cy )','maxdist','maxdist - dist'];

function filledProgram(body: GeneratedBody) {
  const code = body.prompt.flatMap(b => b.type === 'code' && b.language === 'c' ? [b.text] : []).join('\n');
  const answers = new Map<string,string>();
  const letters: string[] = [];
  assert.deepEqual(body.answerParts?.map(p => p.label), ['a','b','c','d']);
  for (const part of body.answerParts!) {
    const alternatives = part.choiceIds.map(id => {
      const item = body.choices[Number(id.split('-').at(-1))-1][0];
      assert(item.type === 'code');
      return item.text;
    });
    assert.deepEqual(alternatives, part.label === 'c' ? stop : shared);
    const answer = body.partAnswers?.find(a => a.kind === 'choice' && a.partId === part.id);
    assert(answer?.kind === 'choice');
    const index = part.choiceIds.indexOf(answer.choiceId);
    assert(index >= 0);
    answers.set(part.label, alternatives[index]);
    letters.push('アイウエオカキク'[index]);
  }
  return {
    code: code.replace(/\[([abcd])\]/g, (_, key: string) => answers.get(key)!),
    key: letters.join(''),
  };
}

const squareDistance = (a: Point, b: Point) => (a[0]-b[0])**2 + (a[1]-b[1])**2;

// A minimum enclosing disk has either a diametral pair or three boundary points.
// Work on the input directly, without using the C program's stopping rule or iterations.
function exactDisk(points: readonly Point[]) {
  const disks: { center: Point; squareRadius: number }[] = [];
  const include = (center: Point, onCircle: Point) => {
    const squareRadius = squareDistance(center,onCircle);
    if (points.every(p => squareDistance(p,center) <= squareRadius)) disks.push({ center, squareRadius });
  };
  for (const [i,a] of points.entries()) for (let j=i+1; j<points.length; j++) {
    const b = points[j];
    include([(a[0]+b[0])/2,(a[1]+b[1])/2],a);
    for (let k=j+1; k<points.length; k++) {
      const c = points[k], u = b[0]-a[0], v = b[1]-a[1], x = c[0]-a[0], y = c[1]-a[1];
      const det = 2*(u*y-v*x);
      if (det !== 0) {
        const ab = squareDistance(a,b), ac = squareDistance(a,c);
        include([a[0]+(ab*y-ac*v)/det, a[1]+(u*ac-x*ab)/det],a);
      }
    }
  }
  assert(disks.length);
  return disks.sort((a,b) => a.squareRadius-b.squareRadius)[0];
}

test('原資料の四欄と二つの解答群を保持し、解答前に入力範囲・精度・復元条件を示す', () => {
  for (let i=0; i<cases.length; i++) {
    const body = spring2004Pm6.build([i]);
    const prompt = body.prompt.flatMap(b => b.type==='paragraph' ? [b.text] : []).join('\n');
    const table = body.prompt.find(b => b.type==='table');
    assert(table?.type==='table');
    assert.deepEqual(table.rows.map(row => row[1]), cases.map(points => points.map(([x,y]) => '('+x+', '+y+')').join('，')));
    for (const term of ['4組に限る','10,000','100回','半分','10の−9乗以下','移動前','10の−8乗以内','−1.0']) {
      assert(prompt.includes(term),term);
    }
    const { key, code } = filledProgram(body);
    assert.equal(key, ['アイウカ','イアウカ','アイウカ','イアウカ'][i]);
    for (const [axis,index] of [['x',0],['y',1]] as const) {
      const values = code.match(new RegExp('double pos_'+axis+'\\[\\] = \\{ ([^}]+) \\};'))?.[1];
      assert(values);
      assert.deepEqual(values.split(', ').slice(0,-1).map(Number),cases[i].map(p => p[index]));
      assert.equal(values.split(', ').at(-1),'EOD');
    }
  }
  assert.equal(spring2004Pm6.sourceAnswer, 'アイウカ');
  assert.throws(() => spring2004Pm6.build([4]));
});

test('四つの入力で表示中のCを実行し、座標・半径の内部値と小数8桁の印字を別解と照合する', () => {
  const directory = mkdtempSync(join(tmpdir(),'fe-circle-'));
  try {
    for (const [i,points] of cases.entries()) {
      const { code } = filledProgram(spring2004Pm6.build([i]));
      const file = join(directory,'circle.c'), binary = join(directory,'circle');
      const instrumented = code.replace('    return 0;', '    printf("RAW %.17g %.17g %.17g\\n", x, y, r);\n    return 0;');
      assert.notEqual(instrumented,code);
      writeFileSync(file,instrumented);
      execFileSync('cc',['-std=c17','-pedantic-errors','-ffp-contract=off',file,'-o',binary,'-lm'],{timeout:30000});
      const output = execFileSync(binary,[],{encoding:'utf8',timeout:2000});
      const printed = output.match(/円の中心座標 \(\s*(\d+\.\d{8})\s*,\s*(\d+\.\d{8})\s*\) 半径 =\s*(\d+\.\d{8})/);
      const raw = output.match(/^RAW (\S+) (\S+) (\S+)$/m);
      assert(printed && raw);
      const {center,squareRadius} = exactDisk(points);
      assert.deepEqual([...center,squareRadius],[[55,55,2050],[30,20,400],[44,40,16],[20,20,200]][i]);
      const expected = [...center,Math.sqrt(squareRadius)];
      for (const result of [printed,raw]) for (const [j,value] of expected.entries()) {
        assert(Math.abs(Number(result[j+1])-value)<=1e-8, '組'+(i+1)+' 座標・半径の誤差');
      }
    }
  } finally { rmSync(directory,{force:true,recursive:true}); }
});
