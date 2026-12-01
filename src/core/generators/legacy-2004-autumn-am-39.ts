import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';
import { drawing } from './legacy-2007-autumn-am-27-53-figures';

// 並列2台と直列1台の接続図は2007年度秋期問34の同題と一致する。
const upTenths = [8, 7, 9, 6] as const;

export const legacy2004AutumnAm39Definition: GenerationDefinition = {
  source: '2004h16a-fe-am-39', title: '並列部分と直列部分を組み合わせた稼働率',
  sourceAnswer: 'イ', reference: [0], version: '3.7.0',
  fields: [field('各コンピュータの共通稼働率', 0, upTenths.length - 1)],
  notes: variableNotes + ' 3台の接続図と並列部分の稼働条件を保ち、各コンピュータの共通稼働率を変える。元の四つの直並列構成の率を小数第3位の昇順に並べる。',
  build(values) {
    const up = upTenths[selectCase(values, upTenths.length)], down = 10 - up;
    const topologies = [up ** 3, (100 - down ** 2) * up, 1000 - (100 - up ** 2) * down, 1000 - down ** 3];
    const options = topologies.map(count => (count / 1000).toFixed(3));
    return { prompt: [
      p('3台のコンピュータA、B、Cを図のように接続する。各コンピュータの稼働率がすべて' + (up / 10) +
        'のとき、システム全体の稼働率は幾らか。AとBの並列部分は、少なくともどちらか1台が稼働していれば稼働する。'),
      p('教材で補った条件として、同一時点での各コンピュータの稼働・停止は相互に独立とする。'),
      drawing('availability', 0),
    ], choices: strings(options), correctIndex: 1,
    explanation: 'A、Bが共に停止する確率は' + (down / 10) + 'の2乗である。図の合流後でCが直列につながっているので、全体の稼働率は（1−' +
      (down / 10) + '²）×' + (up / 10) + '＝' + options[1] + 'となる。' };
  },
};
