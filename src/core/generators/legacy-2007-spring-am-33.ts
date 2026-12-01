import { field, figure, p, strings, variableNotes, type GenerationDefinition } from './definition';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';
import type { BookletFigureDefinition } from '../booklet-figure-extension-contract';

export const availabilityProfile = 'legacy-2007-spring-am-33-availability';
const alt = '入力から上下のAとCに分岐して合流し、次に上下のBとDに分岐して合流すると出力に達する。';
export const spring2007AvailabilityFigure: BookletFigureDefinition = {
  profile: availabilityProfile, domain: [[0, 0]],
  validate: values => { selectCase(values, 1); },
  alt: values => { selectCase(values, 1); return alt; },
};
const cases = [[9, 8], [8, 6], [9, 6], [8, 7]] as const;

export const legacy2007SpringAm33Definition: GenerationDefinition = {
  source: '2007h19h-fe-am-33', title: '二組の並列装置を直列に接続した場合の稼働率',
  sourceAnswer: 'エ', reference: [0], version: '3.7.0', fields: [field('左右の機器の稼働率', 0, 3)],
  notes: variableNotes + ' A/CとB/Dの並列群、その直列接続、並列部分で少なくとも1台が動く条件、最も近い値を選ぶ形式を保持する。率を十分率で変え、四つの接続解釈を小数第2位の数値択にして昇順で表示する。',
  build(values) {
    const [left, right] = cases[selectCase(values, cases.length)];
    const pass = (100 - (10 - left) ** 2) * (100 - (10 - right) ** 2);
    const singlePath = left * right;
    const wrongTwoBranches = 10000 - (100 - singlePath) ** 2;
    const wrongVerticalSeries = 10000 - (100 - left ** 2) * (100 - right ** 2);
    const byValue = [singlePath * 100, wrongTwoBranches, wrongVerticalSeries, pass].sort((a, b) => a - b);
    return { prompt: [
      p('図の四つの装置A〜Dからなるシステム全体のアベイラビリティに最も近い値はどれか。AとCのアベイラビリティを' +
        left / 10 + '、BとDを' + right / 10 + 'とする。並列部分はどちらか一方が稼働していれば稼働する。'),
      p('教材で補った条件として、同一時点における四つの装置の稼働状態は相互に独立とする。'),
      { ...figure(availabilityProfile, [0], '四つの装置の接続', alt), captionPresentation: 'accessible' as const },
    ], choices: strings(byValue.map(n => (n / 10000).toFixed(2))), correctIndex: byValue.indexOf(pass),
    explanation: 'AとCが共に停止する確率は' + ((10 - left) / 10) + '²であり、BとDでも同様に' +
      ((10 - right) / 10) + '²となる。左右の並列部分が両方とも稼働すると全体が稼働するので、その確率は' +
      Number((pass / 10000).toFixed(4)) + '、最も近い選択肢は' + (pass / 10000).toFixed(2) + 'である。' };
  },
};
