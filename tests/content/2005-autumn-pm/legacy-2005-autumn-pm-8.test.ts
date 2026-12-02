import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { q8 } from '../../../src/core/generators/legacy-2005-autumn-pm-8';

const expectedInputs = [
  'Hello java world. Java is wonderful.', 'I saw Iris. IRIS is in IT.',
  'A Bee, a Bird. Bees buzz.', 'Zoom in, ZOOM out. I zoom.',
];
const classes = ['WordTable', 'Counter', 'WordCounter', 'FirstLetterCounter', 'Test'];
const build = (value: number) => q8.definition.build([value]);
type Body = ReturnType<typeof build>;
function choices(body: Body) {
  return body.answerParts!.map(part => part.choiceIds.map(choice => {
    const block = body.choices[Number(choice.slice('choice-value-'.length)) - 1][0];
    assert(block.type === 'code' && block.language === 'java');
    return block.text;
  }));
}
function keys(body: Body) {
  return body.answerParts!.map(part => {
    const a = body.partAnswers!.find(answer => answer.kind === 'choice' && answer.partId === part.id);
    assert(a?.kind === 'choice');
    return part.choiceIds.indexOf(a.choiceId);
  });
}
function reference(input: string) {
  const words: Record<string, number> = {}, letters: Record<string, number> = {};
  for (const raw of input.match(/[a-zA-Z]+/g) ?? []) {
    const word = raw.replace(/[A-Z]/g, c => String.fromCharCode(c.charCodeAt(0) + 32));
    words[word] = (words[word] ?? 0) + 1;
    letters[word[0]] = (letters[word[0]] ?? 0) + 1;
  }
  return [words, letters];
}
function parseExample(example: string) {
  const [words, letters] = example.trim().split(/\s*firstLetterCountTable:\s*/);
  assert(words.startsWith('wordCountTable:\n') && letters);
  const parse = (part: string) => {
    const rows = part.trim().split('\n').map(row => {
      const match = /^([a-z]+)\(([0-9]+)\)$/.exec(row);
      assert(match, row);
      return [match[1], Number(match[2])] as const;
    });
    assert.equal(new Set(rows.map(([word]) => word)).size, rows.length);
    return Object.fromEntries(rows);
  };
  const l = parse(letters);
  assert.deepEqual(Object.keys(l), Object.keys(l).sort());
  return [parse(words.slice('wordCountTable:\n'.length)), l];
}
const indexByExpression: Record<string, (s: string) => number> = {
  "flFreq['a' + str.charAt(0)]": s => 97 + s.charCodeAt(0),
  "flFreq['a' + str.charAt(1)]": s => 97 + s.charCodeAt(1),
  'flFreq[str.charAt(0)]': s => s.charCodeAt(0),
  'flFreq[str.charAt(1)]': s => s.charCodeAt(1),
  "flFreq[str.charAt(0) - 'a']": s => s.charCodeAt(0) - 97,
  "flFreq[str.charAt(1) - 'a']": s => s.charCodeAt(1) - 97,
  "flFreq['z' - str.charAt(0)]": s => 122 - s.charCodeAt(0),
};
test('2005秋午後問8の4欄の全選択肢と出力図を、受理可能な型・初期値・文字の添字で検算する', () => {
  const original = q8.original();
  assert.deepEqual(original, build(0));
  assert.deepEqual(Object.keys(q8.originalPageAlt()), ['32', '33', '34', '35', '36']);
  assert(original.prompt.some(b => b.type === 'paragraph' && b.text.includes('原冊子p.34') && b.text.includes('既定言語')));
  const originalBanks = choices(original);
  assert.deepEqual(originalBanks, [
    ['Counter', 'FirstLetterCounter', 'Object', 'WordCounter', 'WordTable'],
    ['extends Counter', 'extends Object', 'extends WordTable', 'implements Counter', 'implements Object', 'implements WordTable'],
    ['-1', '0', '1', '((Integer) freq.get(str)).intValue()', 'str.length()'],
    Object.keys(indexByExpression).slice(0, 6),
  ]);
  const firstInsert = new Map([['-1', -1], ['0', 0], ['1', 1],
    ['((Integer) freq.get(str)).intValue()', NaN], ['str.length()', 3]]);
  for (let value = 0; value < 4; value++) {
    const body = build(value), banks = choices(body);
    assert.deepEqual(body.answerParts!.map(p => p.id), ['part-a', 'part-b', 'part-c', 'part-d']);
    assert.deepEqual(banks.slice(0, 3), originalBanks.slice(0, 3));
    const codes = body.prompt.filter(b => b.type === 'code' && b.language === 'java');
    assert.equal(codes.length, 5);
    const reversed = codes[3].type === 'code' && codes[3].text.includes("('z' - i)");
    assert.equal(reversed, value === 1 || value === 3);
    // Both concrete counters implement Counter. Object lacks put, neither concrete type accepts both.
    const valid = [
      banks[0].filter(type => type === 'Counter'), banks[1].filter(item => item === 'implements Counter'),
      banks[2].filter(expr => firstInsert.get(expr) === 1),
      banks[3].filter(expr => {
        const f = indexByExpression[expr]; assert(f);
        return ['a', 'ab', 'bac', 'i', 'zim'].every(s => f(s) === (reversed ? 122 - s.charCodeAt(0) : s.charCodeAt(0) - 97));
      }),
    ];
    assert(valid.every(group => group.length === 1));
    assert.deepEqual(keys(body), valid.map(([text], i) => banks[i].indexOf(text)));
    if (value === 0) assert.deepEqual(keys(body), [0, 3, 2, 4]);
    const figure = body.prompt.find(b => b.type === 'code' && b.language === 'text');
    assert(figure?.type === 'code');
    assert.deepEqual(parseExample(figure.text), reference(expectedInputs[value]));
  }
  for (const value of [-1, 4, 1.5]) assert.throws(() => build(value));
});
test('2005秋午後問8の掲載Javaを順次コンパイルし、英語・トルコ語環境の結果をASCII参照集計と比較する', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'opencbt-counter-'));
  // Supply all uppercase initials even when the main example happens to use lowercase i.
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').join(' ');
  const probe = `public class LocaleProbe {
    public static void main(String[] args) {
        WordTable words = new WordTable(new WordCounter());
        WordTable letters = new WordTable(new FirstLetterCounter());
        words.put(args[0]); letters.put(args[0]);
        System.out.println("wordCountTable:\\n" + words);
        System.out.println("firstLetterCountTable:\\n" + letters);
    }
}`;
  try {
    writeFileSync(path.join(dir, 'LocaleProbe.java'), probe);
    for (let i = 0; i < 4; i++) {
      const body = build(i), banks = choices(body), key = keys(body);
      const displayed = body.prompt.flatMap(b => b.type === 'code' && b.language === 'java' ? [b.text] : []);
      assert.equal(displayed.length, classes.length);
      displayed.forEach((section, n) => {
        const filled = section.replace(/［([abcd])］/g, (_, letter: string) => {
          const slot = 'abcd'.indexOf(letter);
          return banks[slot][key[slot]];
        });
        writeFileSync(path.join(dir, classes[n] + '.java'), filled);
      });
      const javac = spawnSync('javac', ['-J-Xmx96m', '--release', '8', '-encoding', 'UTF-8',
        ...[...classes, 'LocaleProbe'].map(n => n + '.java')], { cwd: dir, encoding: 'utf8', timeout: 20000 });
      assert.equal(javac.status, 0, javac.error?.message ?? javac.stderr);
      for (const [language, country] of [['en', 'US'], ['tr', 'TR']]) {
        for (const [main, input] of [['Test', expectedInputs[i]], ['LocaleProbe', alphabet]]) {
          const args = ['-Xmx64m', '-Duser.language=' + language, '-Duser.country=' + country,
            '-cp', dir, main, ...(main === 'LocaleProbe' ? [input] : [])];
          const run = spawnSync('java', args, { encoding: 'utf8', timeout: 5000 });
          assert.equal(run.status, 0, run.error?.message ?? run.stderr);
          assert.deepEqual(parseExample(run.stdout), reference(input));
        }
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
