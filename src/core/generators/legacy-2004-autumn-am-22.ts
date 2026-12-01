import { DataError } from '../errors';
import { field, p, strings, table, variableNotes, type GenerationDefinition } from './definition';

// [Aのヒット時間, Bのヒット時間, Aのミス総時間, Bのミス総時間]、単位はns。
const accessTimes = [
  [15, 10, 50, 70], [30, 10, 50, 55], [24, 10, 50, 56], [20, 10, 50, 60],
  [20, 15, 60, 80], [35, 15, 60, 65], [29, 15, 60, 66], [25, 15, 60, 70],
] as const;
const hitRates = ['0.2', '0.3', '0.5', '0.8'];

export const legacy2004AutumnAm22Definition: GenerationDefinition = {
  source: '2004h16a-fe-am-22',
  title: '二つのシステムの実効アクセス時間とヒット率',
  sourceAnswer: 'エ',
  version: '3.7.0',
  fields: [field('アクセス時間の組', 0, accessTimes.length - 1)],
  reference: [0],
  notes: variableNotes + ' 表の四つの時間を整数nsで変え、ヒット率を小数第1位の4択から求める。ミス時の総時間の解釈を教材で補い、ヒット率の昇順を保つ。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isInteger(index) || index < 0 || index >= accessTimes.length)
      throw new DataError('PARAMETER_CONSTRAINT', 'アクセス時間の組が範囲外です。');
    const [hitA, hitB, missA, missB] = accessTimes[index];
    const missDifference = missB - missA;
    const hitDifference = hitA - hitB;
    const rate = (missDifference / (missDifference + hitDifference)).toFixed(1);
    return {
      prompt: [
        p('キャッシュメモリと主記憶のアクセス時間が表のとおりである二つのシステムA、Bがある。同じプログラムを実行したとき、キャッシュメモリのヒット率と実効アクセス時間は両システムで等しかった。キャッシュメモリのヒット率はどれか。'),
        p('教材で補った条件として、キャッシュメモリの欄はヒット時の総アクセス時間を、主記憶の欄はミス時の総アクセス時間を示す。ミス時の総時間にはキャッシュの照合時間を含む。'),
        table('アクセス時間（単位：ナノ秒）', ['', 'システムA', 'システムB'], [
          ['キャッシュメモリ', String(hitA), String(hitB)], ['主記憶', String(missA), String(missB)],
        ]),
      ],
      choices: strings(hitRates),
      correctIndex: hitRates.indexOf(rate),
      explanation: 'ヒット時はシステムAが' + hitDifference + 'ナノ秒遅く、ミス時は逆にAが' + missDifference +
        'ナノ秒速い。ヒット率をhとすると、両者の平均時間が等しい条件は' + hitDifference + 'h＝' + missDifference +
        '(1−h)。したがってh＝' + missDifference + '÷' + (missDifference + hitDifference) + '＝' + rate + 'である。',
    };
  },
};
