import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2006AutumnAm32Definition as definition } from '../../../src/core/generators/legacy-2006-autumn-am-32';
import official from '../../fixtures/legacy-2006-autumn-am-official-answers.json';

test('問32の原入力は稼働率0.9、目標0.999、台数2〜5と教材による独立条件を保持する', () => {
  const body = definition.build(definition.reference);
  assert.equal(official.records[31].physicalPage, 16);
  assert.equal(official.records[31].officialKey, 'イ');
  assert.equal(body.correctIndex, 1);
  assert(body.prompt.some(b => b.type === 'paragraph' && /0\.9の装置.*0\.999以上/.test(b.text)));
  assert(body.prompt.some(b => b.type === 'paragraph' && /教材で補った.*相互に独立.*1台/.test(b.text)));
});

test('各台数の全等確率状態を個別に数え、しきい値に初めて達する台数を全入力で検算する', () => {
  const answers = new Set<number>();
  for (let i = 0; i < 4; i++) {
    const body = definition.build([i]), stem = body.prompt[0];
    assert(stem.type === 'paragraph');
    const match = stem.text.match(/稼働率0\.(\d)の装置.*稼働率0\.(\d{3})以上/);
    assert(match);
    const up = Number(match[1]), target = Number(match[2]);
    const options = body.choices.map(([b]) => { assert(b.type === 'paragraph'); return Number(b.text); });
    assert.deepEqual(options, [2, 3, 4, 5]);
    const meets = [1, ...options].map(n => {
      let working = 0;
      for (let state = 0; state < 10 ** n; state++) {
        let digits = state;
        for (let unit = 0; unit < n; unit++) {
          if (digits % 10 < up) { working++; break; }
          digits = Math.floor(digits / 10);
        }
      }
      return working * 1000 >= target * 10 ** n;
    });
    const minimum = meets.indexOf(true) + 1;
    assert.equal(options[body.correctIndex!], minimum);
    assert(body.explanation.includes('最低' + minimum + '台'));
    answers.add(minimum);
  }
  assert.equal(answers.size, 4);
});
