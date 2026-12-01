import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { availabilityProfile, legacy2007SpringAm33Definition as system } from '../../../src/core/generators/legacy-2007-spring-am-33';
import { Legacy2007SpringAm33Figure } from '../../../src/ui/Legacy2007SpringAm33Figure';
import official from '../../fixtures/legacy-2007-spring-am-official-answers.json';

test('問33の原図は左A/C・右B/Dの並列群を直列接続し、原問題の4肢と解答を保持する', () => {
  const body = system.build([0]);
  assert.equal(official.records[32].physicalPage, 15);
  assert.equal(official.records[32].officialKey, 'エ');
  assert.equal(body.correctIndex, 3);
  assert.deepEqual(body.choices.map(([b]) => { assert(b.type === 'paragraph'); return b.text; }), ['0.72','0.92','0.93','0.95']);
  const diagram = body.prompt.find(b => b.type === 'diagram');
  assert(diagram?.type === 'diagram' && diagram.scene.kind === 'source_figure');
  assert.equal(diagram.scene.profile, availabilityProfile);
  const svg = renderToStaticMarkup(createElement(Legacy2007SpringAm33Figure, { caption: diagram.caption, values: diagram.scene.values }));
  const title = svg.match(/<title id="([^"]+)">([^<]+)<\/title>/);
  const description = svg.match(/<desc id="([^"]+)">([^<]+)<\/desc>/);
  assert(svg.includes('role="img"'));
  assert(title && description);
  assert.equal(title[2], diagram.caption);
  assert.equal(description[2], diagram.alt);
  assert(svg.includes('aria-labelledby="' + title[1] + '"'));
  assert(svg.includes('aria-describedby="' + description[1] + '"'));
  for (const [name, x, y] of [['A',89,43],['B',238,43],['C',89,109],['D',238,109]] as const)
    assert(svg.match(new RegExp('x="' + x + '" y="' + y + '"[^>]*>' + name + '<')));
  assert(svg.includes('M143 70H184') && svg.includes('M35 37V103') && svg.includes('M292 37V103'));
  assert(body.prompt.some(b => b.type === 'paragraph' && /教材で補った.*相互に独立/.test(b.text)));
});

test('全4条件で各装置に独立の10状態を与え、10,000通りを4種の接続式別に計数する', () => {
  const positions = new Set<number>();
  for (let index = 0; index < 4; index++) {
    const row = system.build([index]), stem = row.prompt[0];
    assert(stem.type === 'paragraph');
    const pair = stem.text.match(/AとCのアベイラビリティを0\.(\d)、BとDを0\.(\d)/);
    assert(pair);
    const counts = [0,0,0,0];
    for (let signature = 0; signature < 10000; signature++) {
      const digits = signature.toString().padStart(4, '0').split('').map(Number);
      const [a,b,c,d] = digits.map((n, pos) => n < Number(pair[pos % 2 === 0 ? 1 : 2]));
      [a && b, (a && b) || (c && d), (a && c) || (b && d), (a || c) && (b || d)].forEach((up,j) => {
        if (up) counts[j]++;
      });
    }
    const options = row.choices.map(([b]) => { assert(b.type === 'paragraph'); return Number(b.text); });
    assert.deepEqual(options, counts.map(n => Math.round(n / 100) / 100).sort((a,b) => a-b));
    assert.equal(new Set(options).size, 4);
    const distances = options.map(value => Math.abs(Math.round(value * 10000) - counts[3]));
    assert.deepEqual(distances.flatMap((diff, j) => diff === Math.min(...distances) ? [j] : []), [row.correctIndex]);
    if (index === 0) assert.deepEqual(counts, [7200, 9216, 9316, 9504]);
    positions.add(row.correctIndex!);
  }
  assert(positions.size > 1);
});
