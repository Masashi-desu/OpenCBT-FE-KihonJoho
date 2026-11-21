import { DataError } from '../errors';
import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const activities = [
  {
    process: '要件定義',
    description: 'システムの利用や運用に関わる人や組織を洗い出し，各者が必要とすることや望むこと，満たすべき制約を整理する。',
    explanation: '関係者を特定し，要望や条件を把握することで，事業の構想をシステムが満たすべき要件として整理する。',
  },
  {
    process: '企画',
    description: '事業上の目標を実現するため，何をシステム化するかの方針を定め，その実現に向けた計画を立てる。',
    explanation: '事業の目的からシステム化の方向を定め，実施するための計画を具体化するのが企画である。',
  },
  {
    process: 'システム開発',
    description: 'システム全体が備えるべき機能と能力を定め，機器やソフトウェアなどに機能を分担させる構成を設計する。',
    explanation: 'システム全体に求められる機能を確定し，どの構成要素で実現するかを設計する活動はシステム開発に含まれる。',
  },
  {
    process: 'ソフトウェア実装',
    description: '関係者の要件を満たすソフトウェア製品やサービスを得るため，ソフトウェアの構成を設計し，成果が要求に適合するかを試験で確かめる。',
    explanation: 'ここでのソフトウェア実装は開発プロセスのまとまりを指す。ソフトウェア方式設計から，要求を満たすか判定する適格性確認までを含む。',
  },
];

export const legacy2018AutumnAm65Definition: GenerationDefinition = {
  source: '2018h30a-fe-am-65',
  title: 'ライフサイクルにおける要件定義',
  sourceAnswer: 'ア',
  version: '3.7.0',
  fields: [field('作業を選ぶプロセス', 0, activities.length - 1)],
  reference: [0],
  notes: variableNotes + ' 原冊子p.31。原問に示された六つのプロセスと四択の役割・順序を維持する。'
    + '要件定義，企画，システム開発，ソフトウェア実装を選び，その活動を問う。構成と適格性確認を別の工程へ移さない。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= activities.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2018年度秋期旧午前問65のプロセス指定が範囲外です');
    }

    const target = activities[index];
    return {
      prompt: [p('企画，要件定義，システム開発，ソフトウェア実装，ハードウェア実装，保守の六つのプロセスから成る一連の開発を考える。'
        + target.process + 'プロセスで実施する作業はどれか。')],
      choices: strings(activities.map(activity => activity.description)),
      correctIndex: index,
      explanation: target.explanation + ' 四肢が扱うのは順に，関係者の要望・制約，事業方針からの実施計画，システム全体の構成，ソフトウェアの設計と適格性確認である。',
    };
  },
};
