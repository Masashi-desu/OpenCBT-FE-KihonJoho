import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2006SpringAm32Definition as systems, legacy2006SpringAm52Definition as audio } from '../../../src/core/generators/legacy-2006-spring-am-32-52';
import official from '../../fixtures/legacy-2006-spring-am-official-answers.json';

test('問32は四構成を画面の台数・率から独立な二状態の分布として積み上げ、最大を求める', () => {
  const chosen = new Set<number>();
  for (let i = 0; i < 4; i++) {
    const body = systems.build([i]);
    assert(body.prompt.some(p => p.type === 'paragraph' && /教材で補った.*相互に独立/.test(p.text)));
    const rates = body.choices.map(([b]) => {
      assert(b.type === 'paragraph');
      const match = b.text.match(/^稼働率(\d+)％の(単一システム|同一システムを(\d+)台並列に接続)$/);
      assert(match);
      const active = Number(match[1]), units = Number(match[3] ?? 1);
      let counts = [1];
      // 正常台数が0、1、…台となる重みを逐次更新する（百分率を整数重みとする）。
      for (let n = 0; n < units; n++) {
        const next = Array(counts.length + 1).fill(0) as number[];
        counts.forEach((v, count) => { next[count] += v * (100 - active); next[count + 1] += v * active; });
        counts = next;
      }
      const total = counts.reduce((sum, weight) => sum + weight, 0);
      return counts.slice(1).reduce((sum, weight) => sum + weight, 0) / total;
    });
    if (i === 0) assert.deepEqual(rates, [0.9919, 0.992, 0.99, 0.99]);
    assert.deepEqual(rates.flatMap((p, index) => p === Math.max(...rates) ? [index] : []), [body.correctIndex]);
    chosen.add(body.correctIndex!);
  }
  assert.equal(chosen.size, 4);
  assert.equal(official.records[31].officialKey, systems.sourceAnswer);
  assert.equal(systems.build([0]).correctIndex, 1);
});

test('問52は受信と再生の時系列を1秒ずつ追い、途切れない待ち時間の最小性を確認する', () => {
  const positions = new Set<number>();
  for (let i = 0; i < 4; i++) {
    const body = audio.build([i]), stem = body.prompt[0];
    assert(stem.type === 'paragraph');
    assert(body.prompt.some(b => b.type === 'paragraph' && /教材で補った.*回線で受信するのにかかる秒数/.test(b.text)));
    const match = stem.text.match(/符号化速度(\d+)kビット.*音声データ(\d+\.\d+)Mバイト.*通信速度(\d+)kビット/);
    assert(match);
    const [play, mbytes, link] = match.slice(1).map(Number);
    const total = Math.round(mbytes * 1000000) * 8 / 1000;
    function uninterrupted(wait: number) {
      let received = 0, used = 0;
      for (let time = 0; used < total; time++) {
        received = Math.min(total, received + link);
        if (time >= wait) used = Math.min(total, used + play);
        if (received < used) return false;
      }
      return true;
    }
    const choices = body.choices.map(([b]) => { assert(b.type === 'paragraph'); return Number(b.text); });
    const first = choices[body.correctIndex!];
    assert(uninterrupted(first));
    assert(!uninterrupted(first - 1));
    assert.deepEqual(choices, [first, total / play, total / link, total / play + total / link].sort((a,b) => a-b));
    assert.equal(new Set(choices).size, 4);
    assert(body.explanation.includes('再生時間では' + (first * link / play) + '秒分'));
    if (i === 0) {
      assert.deepEqual(choices, [50,150,200,350]);
      assert.equal(first * link, 2400);
      assert.equal(first * link / play, 37.5);
    }
    positions.add(body.correctIndex!);
  }
  assert(positions.size > 1);
  assert.equal(official.records[51].officialKey, audio.sourceAnswer);
  assert.equal(audio.build([0]).correctIndex, 0);
});
