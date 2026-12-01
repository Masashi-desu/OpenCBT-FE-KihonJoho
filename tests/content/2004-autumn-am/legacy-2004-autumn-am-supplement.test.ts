import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2004AutumnAm22Definition as cache } from '../../../src/core/generators/legacy-2004-autumn-am-22';
import { legacy2004AutumnAm39Definition as availability } from '../../../src/core/generators/legacy-2004-autumn-am-39';
import { legacy2004AutumnAm26Definition as drives, legacy2004AutumnAm33Definition as processors,
  legacy2004AutumnAm45Definition as web } from '../../../src/core/generators/legacy-2004-autumn-am-reviewed-knowledge';
import type { GenerationDefinition } from '../../../src/core/generators/definition';
import official from '../../fixtures/legacy-2004-autumn-am-official-answers.json';

test('2004秋午前問22は原表の四つの時間とヒット率の四択を維持し、教材の補足を解答前に示す', () => {
  const record = official.records.find(item => item.number === 22);
  assert(record?.physicalPage === 12 && record.officialKey === 'エ');
  const item = cache.build(cache.reference);
  const grid = item.prompt.find(block => block.type === 'table');
  assert(grid?.type === 'table');
  assert.deepEqual(grid.columns, ['', 'システムA', 'システムB']);
  assert.deepEqual(grid.rows, [['キャッシュメモリ', '15', '10'], ['主記憶', '50', '70']]);
  assert.equal(item.correctIndex, 3);
  assert.equal(cache.sourceAnswer, record.officialKey);
  assert(item.prompt.some(b => b.type === 'paragraph' && /教材で補った.*ミス時の総アクセス時間.*照合時間を含む/.test(b.text)));
});

test('8条件で100回のアクセスを再現し、各率の等時間性と一意性を画面の数値から検算する', () => {
  const tables = new Set<string>(), answers = new Set<number>();
  for (let input = 0; input < 8; input++) {
    const item = cache.build([input]);
    const grid = item.prompt.find(b => b.type === 'table');
    assert(grid?.type === 'table');
    const options = item.choices.map(([b]) => { assert(b.type === 'paragraph'); return b.text; });
    assert.deepEqual(options, ['0.2', '0.3', '0.5', '0.8']);
    const matching = options.flatMap((rate, option) => {
      const totals = [0, 0];
      for (let access = 0; access < 100; access++) {
        const row = grid.rows[access < Number(rate) * 100 ? 0 : 1];
        totals[0] += Number(row[1]);
        totals[1] += Number(row[2]);
      }
      if (input === 0 && option === 3) assert.deepEqual(totals, [2200, 2200]);
      return totals[0] === totals[1] ? [option] : [];
    });
    assert.deepEqual(matching, [item.correctIndex]);
    assert(item.explanation.includes('＝' + options[matching[0]]));
    tables.add(JSON.stringify(grid.rows));
    answers.add(matching[0]);
  }
  assert.equal(tables.size, 8);
  assert.equal(answers.size, 4);
});

test('問22の原表では主記憶を追加時間とみなす別モデルで0.75になり、補足が必要である', () => {
  // 100アクセスのうち75回ヒットする。毎回キャッシュを照合しミス時だけ追加で主記憶へアクセス。
  assert.equal(100 * 15 + 25 * 50, 100 * 10 + 25 * 70);
  assert.notEqual(100 * 15 + 20 * 50, 100 * 10 + 20 * 70);
  for (const invalid of [[], [-1], [8], [0, 1], [0.5], [Number.NaN]]) assert.throws(() => cache.build(invalid));
});

function textBody(def: GenerationDefinition, input: number) {
  const body = def.build([input]);
  const prompt = body.prompt.flatMap(b => b.type === 'paragraph' ? [b.text] : []).join(' ');
  const options = body.choices.map(blocks => {
    assert.equal(blocks.length, 1);
    assert(blocks[0].type === 'paragraph');
    return blocks[0].text;
  });
  assert(prompt.includes('教材で補った条件'));
  assert.equal(new Set(options).size, 4);
  return { body, prompt, options };
}

test('問26は装置ごとの独立した特性表で各本文に該当する装置を一意に特定する', () => {
  // 光磁気媒体は磁化に依存する情報を光学的に読み取る。
  const materials = [
    { label: '磁気ディスク', read: 'head', medium: 'platter' },
    { label: '磁気テープ', read: 'head', medium: 'tape' },
    { label: '光磁気ディスク', read: 'optical', medium: 'platter' },
    { label: 'フロッピーディスク', read: 'head', medium: 'flexible' },
  ];
  const predicates = [(d: typeof materials[number]) => d.read !== 'head', (d: typeof materials[number]) => d.medium === 'tape',
    (d: typeof materials[number]) => d.medium === 'flexible',
    (d: typeof materials[number]) => d.read === 'head' && d.medium === 'platter'];
  const markers = ['磁気ヘッドによる検出を用いない', '円盤状の記録面を回転させない', '硬い円盤を用いない', '硬い円盤上のトラックを磁気ヘッドで読み取る'];
  for (const [input, predicate] of predicates.entries()) {
    const { body, prompt, options } = textBody(drives, input);
    assert(prompt.includes(markers[input]));
    assert.deepEqual(options, materials.map(d => d.label));
    assert.deepEqual(materials.filter(predicate).map(d => d.label), [options[body.correctIndex!]]);
    if (input === 3) {
      assert(options.every(option => !prompt.includes(option)));
      assert(!prompt.includes('取り換え') && !prompt.includes('取り出し'));
    }
    if (!input) assert(body.explanation.includes('磁化'));
  }
  assert.equal(official.records.find(r => r.number === 26)?.officialKey, drives.sourceAnswer);
  assert.equal(drives.build([0]).correctIndex, 2);
});

test('問33はメモリ共有・OS・スケジューラ・同期の四肢を各構成の独立した意味表と照合する', () => {
  const records = [
    ['対称型', ['同じ物理的な主記憶', '単一のOS', 'タスク間で同期', 'ジョブやトランザクション'], 'タスク間で同期', '同じデータ'],
    ['物理的な共有メモリはない', ['データは通信', '同じ主記憶のOS', '同じ物理番地', '一つのCPUだけ'], 'データは通信', 'アドレス空間'],
    ['入出力割込みの処理を一方', ['疎結合構成', '役割の違い', 'どちらのCPUにでも', '同期は不要'], '役割の違い', '非対称'],
    ['実行開始後', ['命令を直接', 'OSのメモリ領域を共有', '各命令を', 'どのノードに渡すか'], 'どのノードに渡すか', 'ジョブ'],
  ] as const;
  for (const [index, [condition, claims, correct, reason]] of records.entries()) {
    const { body, options, prompt } = textBody(processors, index);
    assert(prompt.includes(condition));
    for (const [c, marker] of claims.entries()) assert(options[c].includes(marker));
    assert.deepEqual(options.filter(s => s.includes(correct)), [options[body.correctIndex!]]);
    assert(body.explanation.includes(reason));
  }
  assert.equal(official.records.find(r => r.number === 33)?.officialKey, processors.sourceAnswer);
  assert.equal(processors.build([0]).correctIndex, 2);
});

test('問39は1,000通りの独立な状態で四つの接続条件をそれぞれ集計し、原図の分岐と合流を照合する', () => {
  for (let input = 0; input < 4; input++) {
    const { body, prompt, options } = textBody(availability, input);
    assert(prompt.includes('相互に独立'));
    const match = prompt.match(/すべて0\.(\d)/);
    assert(match);
    const [diagram] = body.prompt.filter(b => b.type === 'diagram');
    assert(diagram?.type === 'diagram' && diagram.scene.kind === 'source_figure');
    assert.equal(diagram.scene.profile, 'legacy-2007-autumn-am-34-availability');
    assert.deepEqual(diagram.scene.values, [0]);
    const count = [0, 0, 0, 0], up = Number(match[1]);
    for (let i = 0; i < 1000; i++) {
      const a = i % 10 < up, b = Math.floor(i / 10) % 10 < up, c = Math.floor(i / 100) < up;
      [a && b && c, (a || b) && c, (a && b) || c, a || b || c].forEach((operational, opt) => {
        if (operational) count[opt]++;
      });
    }
    assert.deepEqual(options, count.map(n => (n / 1000).toFixed(3)));
    assert.equal(Number(options[body.correctIndex!]) * 1000, count[1]);
    if (!input) assert.deepEqual(count, [512, 768, 928, 992]);
  }
  assert.equal(official.records.find(r => r.number === 39)?.officialKey, availability.sourceAnswer);
});

test('問45の四方式を2004年の実行環境と言語の対応から全件判定する', () => {
  const platforms = [
    { name: 'JavaScript', mechanism: 'ECMAScript', client: true, server: true },
    { name: 'Javaアプレット', mechanism: 'クライアント側のJavaホスト', client: true, server: false },
    { name: 'Javaサーブレット', mechanism: 'サーバ側のJavaコンテナ', client: false, server: true },
    { name: 'VBScript', mechanism: 'Visual Basic系のスクリプト', client: true, server: true },
  ];
  const selections = [platforms.filter(p => p.server && !p.client), platforms.filter(p => p.mechanism.includes('Javaホスト')),
    platforms.filter(p => p.mechanism === 'ECMAScript'), platforms.filter(p => p.mechanism.includes('Visual Basic'))];
  const markers = ['サーバ側のコンテナ', '対応するJavaプラグイン', 'ECMAScriptに基づく', 'Classic ASP'];
  for (const [index, selection] of selections.entries()) {
    const { body, prompt, options } = textBody(web, index);
    assert(prompt.includes(markers[index]));
    assert.deepEqual(options, platforms.map(p => p.name));
    assert.deepEqual(selection.map(p => p.name), [options[body.correctIndex!]]);
    assert(body.explanation.includes(options[body.correctIndex!]));
  }
  assert.equal(official.records.find(r => r.number === 45)?.officialKey, web.sourceAnswer);
  assert.equal(web.build([0]).correctIndex, 2);
});
