import { DataError } from '../errors';
import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const concepts = [
  {
    term: 'SFA',
    description: '提案内容や商談の経過を営業システムで共有し，担当者の手間を減らして顧客への対応や販売成果を改善する。',
    explanation: 'SFAは営業担当者が商談の状況や提案の履歴を共有し，営業を進めるための仕組みである。',
  },
  {
    term: 'アウトソーシング',
    description: '自社の強みを発揮する事業へ人員や予算を回せるように，それ以外の社内業務を社外の事業者に任せる。',
    explanation: 'アウトソーシングでは業務の遂行を外部に委ねる。ここでは，自社が中核に置く事業に経営資源を集中させる目的で周辺業務を委託している。',
  },
  {
    term: 'BPR',
    description: '部門ごとの分担を前提にせず仕事の流れを組み直し，処理時間や経費を減らしながら，成果物の質と利用者への対応を大幅に改善する。',
    explanation: 'BPRは業務を最初から最後まで見渡し，従来の分担や手順を根本から組み直して業務の成果を大きく改善する。',
  },
  {
    term: 'SOA',
    description: '業務機能を，呼出し方法を定めた独立の単位として提供し，必要な機能を連携させてシステムを組み立てる。',
    explanation: 'SOAはサービス指向アーキテクチャである。呼出し側は取り決められた方法で業務機能を利用でき，機能を提供する側の実装の詳細を抱え込まずに組み合わせられる。',
  },
];

export const legacy2018SpringAm62Definition: GenerationDefinition = {
  source: '2018h30h-fe-am-62',
  title: '情報化・業務変革の概念',
  sourceAnswer: 'エ',
  version: '3.7.0',
  fields: [field('説明を選ぶ対象', 0, concepts.length - 1)],
  reference: [3],
  notes: variableNotes + ' 原冊子p.29。名称から説明を選ぶ四肢の役割・順序を維持する。'
    + '営業支援、周辺業務の委託、業務改革、機能単位の連携の四つで、設問の対象が変わる。本文と説明は事実に基づき独立記述する。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= concepts.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2018年度春期旧午前問62の対象が範囲外です');
    }

    const target = concepts[index];
    return {
      prompt: [p(target.term + 'の説明として，適切なものはどれか。')],
      choices: strings(concepts.map(concept => concept.description)),
      correctIndex: index,
      explanation: target.explanation + ' 四つの説明は，営業の進め方の支援，業務の担当先の変更，仕事の流れの再設計，ソフトウェア機能の構成という異なる目的や対象を扱う。',
    };
  },
};
