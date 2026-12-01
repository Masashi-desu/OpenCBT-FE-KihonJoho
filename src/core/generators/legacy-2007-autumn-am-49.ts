import { DataError } from '../errors';
import { field, p, strings, table, variableNotes, type GenerationDefinition } from './definition';

// 工程の配分と完成本数を変える。原問の組は1,200本、プログラミング工程25%。
const cases = [25, 30].flatMap(programmingShare =>
  [600, 1200, 1800, 2400].map(finished => ({ programmingShare, finished })));

export const legacy2007AutumnAm49Definition: GenerationDefinition = {
  source: '2007h19a-fe-am-49',
  title: '工程の工数配分とプロジェクト全体の進捗度',
  sourceAnswer: 'ウ',
  version: '3.7.0',
  fields: [field('完成本数と工程の工数配分の組', 0, cases.length - 1)],
  reference: [1],
  notes: variableNotes + ' 完成本数とプログラミング・テストの工数配分を変える。予定工数が等しいことと完成時の計上を教材の補足として示す。百分率は整数で計算し、数値択を昇順に保つ。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isInteger(index) || index < 0 || index >= cases.length)
      throw new DataError('PARAMETER_CONSTRAINT', '進捗度を計算する条件の組が範囲外です。');
    const { programmingShare, finished } = cases[index];
    const fractionDone = finished / 3000;
    const priorShare = 8 + 16 + 20;
    const contribution = programmingShare * finished / 3000;
    const answer = priorShare + contribution;
    const choices = [fractionDone * 100, priorShare, answer, priorShare + programmingShare * (3000 - finished) / 3000].sort((a, b) => a - b);
    return {
      prompt: [
        p('あるプロジェクトの予定工数を表の割合で配分した。基本設計からプログラム設計までが計画どおり終了し、現在はプログラミング段階である。3,000本のうち' + finished.toLocaleString('ja-JP') + '本が完成したとき、プロジェクト全体の進捗度は何％か。'),
        p('教材で補った条件として、各プログラムの予定工数は等しく、完成した時点でその1本分を進捗に計上する。'),
        table('予定工数の配分', ['基本設計', '詳細設計', 'プログラム設計', 'プログラミング', 'テスト'],
          [['0.08', '0.16', '0.20', (programmingShare / 100).toFixed(2), ((56 - programmingShare) / 100).toFixed(2)]]),
      ],
      choices: strings(choices.map(String)),
      correctIndex: choices.indexOf(answer),
      explanation: '終了した三つの設計工程で全体の44％を完了した。プログラミング工程では、予定工数の等しい3,000本のうち' +
        finished.toLocaleString('ja-JP') + '本が完成し、全体の工数の' + programmingShare + '％のうち' +
        (fractionDone * 100) + '％を計上する。全体の進捗度は44＋' + contribution + '＝' + answer + '％となる。',
    };
  },
};
