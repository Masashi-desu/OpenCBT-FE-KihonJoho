import { DataError } from '../errors';
import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const approaches = [
  {
    name: '企業資源計画（ERP）',
    description: '会社全体の資金，人員，設備の配分を部門横断で計画・管理し，事業を効率よく進められるようにする。',
    explanation: '企業資源計画（ERP）は，会社全体の経営資源の利用をまとめて計画し，有効に配分する考え方である。',
  },
  {
    name: 'BPR',
    description: '従来の仕事の組み立てを白紙から見直し，情報技術を活用して手順や役割を組み替え，会社の業務の仕組みを大きく変える。',
    explanation: 'BPRは，もとの仕組みに部分的な改善を施すだけで済ませず，業務の流れ自体を組み直す改革である。',
  },
  {
    name: 'ベンチマーキング',
    description: '自社の製品，提供するサービス，業務の進め方がどの水準にあるかを，最も手強い競争相手やその分野を先導する企業と照らし合わせて調べる。指標の数値と取組の質の両面で差を把握する。',
    explanation: 'ベンチマーキングでは高い水準の企業を比較基準として，自社の製品，サービス，業務の違いを数値と内容の両面から捉える。',
  },
  {
    name: 'コアコンピタンス経営',
    description: '利益を生み，競合より優れている自社固有の技術や技能を見極め，その強みを伸ばす領域に人員や資金を集中させる。',
    explanation: 'コアコンピタンス経営では，競争優位につながる独自の能力を核にして経営資源を重点的に配分する。',
  },
];

export const legacy2009SpringAm68Definition: GenerationDefinition = {
  source: '2009h21h-fe-am-68',
  title: '企業経営で用いられる考え方',
  sourceAnswer: 'ウ',
  version: '3.7.0',
  fields: [field('説明を選ぶ経営手法', 0, approaches.length - 1)],
  reference: [2],
  notes: variableNotes + ' 原冊子p.27。四肢の役割と順序を維持する。'
    + '企業自身と外部企業を比較すること，製品・サービス・業務を数値と内容の両方で調べることを保つ。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= approaches.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2009年度春期旧午前問68の経営手法指定が範囲外です');
    }

    const approach = approaches[index];
    return {
      prompt: [p('企業経営で用いられる' + approach.name + 'の説明に当てはまるものはどれか。')],
      choices: strings(approaches.map(candidate => candidate.description)),
      correctIndex: index,
      explanation: approach.explanation + ' 四肢の着目点は順に，全社の資源管理，業務手順の改革，外部企業との比較，自社固有の強みへの集中である。',
    };
  },
};
