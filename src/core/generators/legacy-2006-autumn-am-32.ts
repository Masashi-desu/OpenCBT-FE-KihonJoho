import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';

// 装置1台の稼働率は十分率、目標の稼働率は千分率で正確に比較する。
const cases = [[9, 999], [9, 990], [8, 995], [8, 999]] as const;
const counts = [2, 3, 4, 5];
export const legacy2006AutumnAm32Definition: GenerationDefinition = {
  source: '2006h18a-fe-am-32', title: '並列装置を何台用意すれば目標を満たすか',
  sourceAnswer: 'イ', reference: [0], version: '3.7.0', fields: [field('各装置と目標の稼働率', 0, cases.length - 1)],
  notes: variableNotes + ' 各装置の独立した稼働状態と、1台あれば動作することを明示する。整数台数の選択肢と「以上」「最低」を維持する。',
  build(values) {
    const [up, target] = cases[selectCase(values, cases.length)];
    const down = 10 - up;
    const minimum = counts.find(n => (10 ** n - down ** n) * 1000 >= target * 10 ** n)!;
    const actual = 1 - (down / 10) ** minimum, previous = 1 - (down / 10) ** (minimum - 1);
    return { prompt: [
      p('稼働率' + (up / 10) + 'の装置を用いて、稼働率' + (target / 1000).toFixed(3) +
        '以上の多重化システムを作りたい。この装置を最低何台並列に接続すればよいか。'),
      p('教材で補った条件として、同一時点における装置の稼働・停止は相互に独立とし、少なくとも1台が稼働すればシステムが稼働する。'),
    ], choices: strings(counts.map(String)), correctIndex: counts.indexOf(minimum),
    explanation: 'n台全部が停止する確率は' + (down / 10) + 'のn乗で、システム稼働率はその補数となる。' +
      (minimum - 1) + '台の' + Number(previous.toFixed(minimum - 1)) + 'は目標未満、' + minimum + '台の' +
      Number(actual.toFixed(minimum)) + 'は目標以上なので、最低' + minimum + '台が必要である。' };
  },
};
