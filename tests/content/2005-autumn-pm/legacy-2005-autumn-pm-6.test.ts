import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { q6 } from '../../../src/core/generators/legacy-2005-autumn-pm-6';

const parameters = [[12, 999999], [10, 999998], [8, 888888], [14, 999997]];
const build = (i: number) => q6.definition.build([i]);
type Body = ReturnType<typeof build>;
const loopChoices = ['(m_sts == EOF) && (t_sts == EOF)', '(m_sts == EOF) || (t_sts == EOF)',
  '(m_sts != EOF) && (t_sts != EOF)', '(m_sts != EOF) || (t_sts != EOF)',
  'm_sts == EOF', 'm_sts != EOF', 't_sts == EOF', 't_sts != EOF'];
const outputChoices = [
  'om_usrid, om_magid, om_ldate', 'om_usrid, om_magid, t_ldate',
  'om_usrid, t_magid, om_ldate', 'om_usrid, t_magid, t_ldate',
  't_usrid, om_magid, om_ldate', 't_usrid, om_magid, t_ldate',
  't_usrid, t_magid, om_ldate', 't_usrid, t_magid, t_ldate',
];
function readBanks(body: Body) {
  const banks = body.answerParts!.map(part => part.choiceIds.map(id => {
    const block = body.choices[Number(id.replace('choice-value-', '')) - 1][0];
    assert(block.type === 'code' && block.language === 'c'); return block.text;
  }));
  const keys = body.answerParts!.map(part => {
    const answer = body.partAnswers!.find(a => a.kind === 'choice' && a.partId === part.id);
    assert(answer?.kind === 'choice'); return part.choiceIds.indexOf(answer.choiceId);
  });
  return { banks, keys };
}
test('2005秋午後問6の原解答群と全4条件を維持し、EOF・三項目の出所・打切りの唯一解を検算する', () => {
  const fixed = q6.original();
  assert.deepEqual(fixed, build(0));
  assert.deepEqual(Object.keys(q6.originalPageAlt()), ['25', '26', '27', '28']);
  const states = [[false, false], [false, true], [true, false], [true, true]];
  const truth = states.map(([old, tx]) => [!old && !tx, !old || !tx, old && tx, old || tx, !old, old, !tx, tx]);
  for (const [index, [width, mark]] of parameters.entries()) {
    const body = build(index), { banks, keys } = readBanks(body);
    const checks = ['b_date', 'om_ldate', 't_ldate'].flatMap(v => [v + ' == ' + mark, v + ' != ' + mark]);
    assert.deepEqual(banks, [loopChoices, outputChoices, checks, outputChoices]);
    assert.deepEqual(keys, [3, 0, 5, 7]);
    assert.deepEqual(loopChoices.map((_, i) => truth.map(row => row[i]))
      .flatMap((column, i) => JSON.stringify(column) === JSON.stringify([false, true, true, true]) ? [i] : []), [keys[0]]);
    assert.deepEqual(banks[1].filter(row => row.split(', ').every(v => v.startsWith('om_'))), [banks[1][keys[1]]]);
    assert.deepEqual(banks[3].filter(row => row.split(', ').every(v => v.startsWith('t_'))), [banks[3][keys[3]]]);
    assert.deepEqual(banks[2].filter(row => row.startsWith('t_ldate != ')), [banks[2][keys[2]]]);
    const layout = body.prompt.find(b => b.type === 'table' && b.caption.includes('レコード様式'));
    assert(layout?.type === 'table');
    assert.deepEqual(layout.rows[0], [width + 'けた', '1けた', width + 'けた', '1けた', '6けた']);
    assert(body.prompt.some(b => b.type === 'paragraph' && b.text.includes('原冊子p.27') && b.text.includes('0埋め')));
  }
  for (const x of [-1, 4, 2.5]) assert.throws(() => build(x));
});
type RecordLine = [string, string, string];
const line = (fields: RecordLine) => fields.join(' ') + '\n';
function merged(old: RecordLine[], tx: RecordLine[], month: string, cancel: string) {
  const selected = new Map<string, RecordLine>();
  for (const row of [...old, ...tx]) selected.set(row[0] + ' ' + row[1], row);
  return [...selected.keys()].sort().map(key => selected.get(key)!)
    .filter(([, , end]) => end >= month && end !== cancel).map(line).join('');
}
test('2005秋午後問6の表示Cを全条件で実行し、集合による突合せ更新と出力の先頭0を照合する', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'opencbt-subscriptions-'));
  try {
    for (const [index, [width, mark]] of parameters.entries()) {
      const body = build(index), { banks, keys } = readBanks(body);
      const code = body.prompt.find(b => b.type === 'code' && b.text.startsWith('#include'));
      assert(code?.type === 'code');
      const filled = code.text.replace(/［([abcd])］/g, (_, label: string) => {
        const i = 'abcd'.indexOf(label); return banks[i][keys[i]];
      });
      const src = path.join(dir, 'main.c'), exe = path.join(dir, 'master');
      writeFileSync(src, filled + '\n#include <stdlib.h>\nint main(int argc, char **argv) {\n' +
        '    if (argc != 6) return 2;\n    update_master(argv[1], argv[2], argv[3], atoi(argv[4]), atoi(argv[5]));\n    return 0;\n}\n');
      const built = spawnSync('cc', ['-std=c17', '-pedantic-errors', '-Wall', '-Wextra', '-Werror', src, '-o', exe],
        { encoding: 'utf8', timeout: 10000 });
      assert.equal(built.status, 0, built.error?.message ?? built.stderr);
      const row = (user: string, magazine: string, date: string): RecordLine =>
        [user.padStart(width, '0'), magazine.padStart(width, '0'), date];
      for (const current of ['000102', '099912', '200501']) {
        const lower = String(Number(current) - 1).padStart(6, '0');
        // Use a real earlier month for January rather than YYYY00.
        const expired = current.endsWith('01') ? String(Number(current.slice(0, 4)) - 1).padStart(4, '0') + '12' : lower;
        const old = [row('A','A',current), row('A','B','203012'), row('C','A',expired), row('D','A',current)];
        const tx = [row('A','B',current), row('B','A',current), row('D','A',String(mark)), row('E','Z','204502')];
        const cases: [RecordLine[], RecordLine[]][] = [[[], []], [old, []], [[], tx], [old, tx]];
        for (const [m, t] of cases) {
          const files = ['old', 'transaction', 'out'].map(name => path.join(dir, name));
          writeFileSync(files[0], m.map(line).join('')); writeFileSync(files[1], t.map(line).join(''));
          const run = spawnSync(exe, [...files, current.slice(0, 4), current.slice(4)], { encoding: 'utf8', timeout: 2000 });
          assert.equal(run.status, 0, run.error?.message ?? run.stderr);
          assert.equal(readFileSync(files[2], 'utf8'), merged(m, t, current, String(mark)));
        }
      }
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
