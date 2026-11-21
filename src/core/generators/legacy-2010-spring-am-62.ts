import { DataError } from '../errors';
import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const concepts = [
  {
    term: 'アライアンス',
    description: '複数の企業がそれぞれ独立したまま，各社の技術や販路を持ち寄り，新しい製品の開発や販売を共同で進める。',
    explanation: '企業が独立性を保ちながら，それぞれの経営資源を持ち寄って共通の目的に取り組む形はアライアンスに当たる。',
  },
  {
    term: 'コアコンピタンス',
    description: '顧客に独自の価値を届けるために企業が培ってきた力のうち，競合企業には容易にまねできず，競争力の基礎になる能力を指す。',
    explanation: '顧客に価値を提供し，競合が容易にまねできない自社の中核的な能力はコアコンピタンスに当たる。',
  },
  {
    term: 'ゴーイングコンサーン',
    description: '会社が今後も事業を続けると見込んで，財務諸表を作成するときに置く前提を指す。',
    explanation: 'ゴーイングコンサーンは継続企業の前提である。将来にわたって事業を続けるという見通しを，企業会計の前提として扱う。',
  },
  {
    term: 'リエンジニアリング',
    description: 'それまでの部門分担や手順をいったん白紙にし，仕事の流れを一から組み直す。所要時間と経費を抑え，成果物の質や顧客への対応を高めるなど，業務全体で大幅な改善を目指す。',
    explanation: 'リエンジニアリングでは業務の流れ自体を作り替えて大きな改善を狙う。BPRはこの考え方に沿った業務改革である。',
  },
];

export const legacy2010SpringAm62Definition: GenerationDefinition = {
  source: '2010h22h-fe-am-62',
  title: '業務の流れを根本から改革する考え方',
  sourceAnswer: 'エ',
  version: '3.7.0',
  fields: [field('説明する経営上の考え方', 0, concepts.length - 1)],
  reference: [3],
  notes: variableNotes + ' 原冊子p.27。説明を読み，該当する名称を原問の四択から選ぶ。'
    + '費用・仕事の質・顧客への対応・所要時間の成果を業務全体の再設計で大幅に改善する意味を保つ。書籍や翻訳の定型文は使用しない。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= concepts.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2010年度春期旧午前問62の対象が範囲外です');
    }

    const concept = concepts[index];
    return {
      prompt: [p(concept.description + ' この説明に当てはまるものはどれか。')],
      choices: strings(concepts.map(candidate => candidate.term)),
      correctIndex: index,
      explanation: concept.explanation + ' 四つの用語は，企業間の協業，自社の中核能力，企業会計の前提，業務の流れの再設計をそれぞれ表す。',
    };
  },
};
