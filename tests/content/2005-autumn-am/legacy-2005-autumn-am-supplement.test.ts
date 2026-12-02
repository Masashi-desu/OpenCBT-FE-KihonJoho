import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2005AutumnAm11Definition as search, legacy2005AutumnAm17Definition as pipeline, legacy2005AutumnAm34Definition as memory,
  legacy2005AutumnAm43Definition as testing } from '../../../src/core/generators/legacy-2005-autumn-am-supplement';
import official from '../../fixtures/legacy-2005-autumn-am-official-answers.json';

function searchCounts(n: number, key: number) {
  const array = Array.from({ length: n }, (_, i) => i);
  let lo = 0, hi = n - 1, binary = 0, linear = 0;
  while (lo <= hi) {
    binary++;
    const mid = Math.floor((lo + hi) / 2);
    if (array[mid] === key) break;
    if (array[mid] < key) lo = mid + 1;
    else hi = mid - 1;
  }
  for (const value of array) { linear++; if (value === key) break; }
  // 完全に空/一致するバケットを1回読む。スロット数をnとともに増やす。
  const buckets = new Map(array.map(v => [v, v]));
  assert.equal(buckets.get(key), key < n ? key : undefined);
  return [binary, linear, 1];
}
test('問11は探索位置・回数別の実処理回数から表の緊密な次数を判定する', () => {
  const orders = [['log₂ n','n','1'], ['n log₂ n','n²','n'], ['1','n','1'], ['log₂ n','1','1']];
  const markers = ['存在しないキーを1回', '存在しないキーをn回', '配列の中央', '配列の先頭'];
  for (let input = 0; input < 4; input++) {
    const body = search.build([input]);
    assert(body.prompt.some(b => b.type === 'paragraph' && b.text.includes(markers[input]) && b.text.includes('同じ増加率')));
    for (const k of [4,5,6,7,8]) {
      const n = 2 ** k - 1, midpoint = (n - 1) / 2;
      const key = input === 2 ? midpoint : input === 3 ? 0 : n;
      const total = searchCounts(n, key).map(count => count * (input === 1 ? n : 1));
      const expected = [[k,n,1], [k*n,n*n,n], [1,midpoint+1,1], [k,1,1]][input];
      assert.deepEqual(total, expected);
    }
    const correct = body.choices.flatMap(([block],i) => {
      assert(block.type === 'table');
      assert.deepEqual(block.columns, ['2分探索','線形探索','ハッシュ探索']);
      assert.equal(block.rows.length, 1);
      return JSON.stringify(block.rows[0]) === JSON.stringify(orders[input]) ? [i] : [];
    });
    assert.deepEqual(correct,[body.correctIndex]);
  }
  assert.equal(search.sourceAnswer, official.records[10].officialKey);
});

test('問17は1段ずつ進める命令スケジュールで最終命令の完了サイクルを独立計算する', () => {
  for (let input = 0; input < 4; input++) {
    const body = pipeline.build([input]), stem = body.prompt[0];
    assert(stem.type === 'paragraph');
    const match = stem.text.match(/命令が(\d+)サイクル.*、(\d+)命令を/);
    assert(match);
    const depth = Number(match[1]), n = Number(match[2]);
    const state: (number | null)[] = Array(depth).fill(null);
    let cycle = 0, done = 0;
    while (done < n) {
      cycle++;
      state.copyWithin(1,0,depth-1);
      state[0] = cycle <= n ? cycle : null;
      if (state[depth-1] !== null) done++;
    }
    const nums = body.choices.map(([b]) => { assert(b.type === 'paragraph'); return Number(b.text); });
    assert.deepEqual(nums,[n,n+1,cycle,n+depth]);
    assert.equal(nums[body.correctIndex!],cycle);
    assert(body.prompt.some(b => b.type === 'paragraph' && /初期状態は空.*各段は1サイクル.*毎サイクル1命令/.test(b.text)));
    if (!input) assert.equal(cycle,24);
  }
  assert.equal(pipeline.sourceAnswer,official.records[16].officialKey);
});

test('問34は各操作を適用した後の2資源の上限を比較して、起動できる処置を特定する', () => {
  for (let input = 0; input < 4; input++) {
    const body = memory.build([input]), note = body.prompt[1];
    assert(note.type === 'paragraph');
    const m=note.text.match(/必要なスワップ領域は(\d+)M.*上限は(\d+)M.*空きは(\d+)M/);
    assert(m);
    const [need,cap,free]=m.slice(1).map(Number);
    assert(Math.min(cap, free)<need);
    const actions = [[Infinity,free],[cap,Infinity],[cap,free],[cap,free]];
    const works=actions.flatMap(([limit,left],i)=>Math.min(limit,left)>=need ? [i] : []);
    assert.deepEqual(works,[body.correctIndex]);
    assert.deepEqual(body.choices.map(([b]) => { assert(b.type === 'paragraph'); return b.text; }),[
      '仮想記憶の大きさの設定値を増やす。','磁気ディスク上の不要なファイルを消去する。','接続してある周辺装置を外す。','ワークシート中の未使用の列を表示しないようにする。',
    ]);
  }
  assert.equal(memory.sourceAnswer,official.records[33].officialKey);
});

test('問43は負荷・結合・単体・回帰の対象と目的を4シナリオで照合する', () => {
  const matrix = [['同時利用者数', '負荷テスト'], ['引数の形式', 'モジュール間のインタフェーステスト'],
    ['モジュール仕様の入出力','モジュール仕様書に基づいた動作確認テスト'], ['過去に合格','レグレッションテスト']];
  for (let i=0;i<matrix.length;i++) {
    const body=testing.build([i]), [marker,answer]=matrix[i];
    assert(body.prompt.some(b => b.type==='paragraph' && b.text.includes(marker)));
    const options=body.choices.map(([b])=>{assert(b.type==='paragraph');return b.text;});
    assert.deepEqual(options,matrix.map(item=>item[1]));
    assert.deepEqual(options.flatMap((o,i)=>o===answer?[i]:[]),[body.correctIndex]);
  }
  assert.equal(testing.sourceAnswer,official.records[42].officialKey);
});
