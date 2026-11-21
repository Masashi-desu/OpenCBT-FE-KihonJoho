import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const work = [
  {
    focus: '利用側と仕様を確定する',
    choice: '依頼元の物流担当者に意見を聞き、出荷指示を受け付ける締切時刻と、締切後の指示を翌営業日扱いにする仕様を決める。',
    reason: '依頼元の意見を踏まえ、ソフトウェアで何を実現するかを確定する作業である。',
  },
  {
    focus: 'ソフトウェア方式設計を行う',
    choice: '合意した要件を基に、注文の取込み、在庫引当て、倉庫への出荷指示を担う構成要素を定め、それらのつながりを含むソフトウェア全体の構成を決める。',
    reason: '要件に応じて、ソフトウェアの上位構造と個々の構成要素を決める作業である。',
  },
  {
    focus: '処理手順を実装できる粒度まで設計する',
    choice: '在庫引当ての中で注文の各行に対応する在庫数を読み、不足なら保留する手順を、コードの個々の命令を書ける細かさまで決める。',
    reason: '一つの構成要素の処理を、実際のコードへ移せる粒度まで具体化する作業である。',
  },
  {
    focus: '要求内容を整理して詳しく分析する',
    choice: '注文から出荷までの要求を業務の流れ図にまとめ、品物を取りそろえて確認する作業を段階に分け、必要な入力情報と条件を掘り下げる。',
    reason: '実現方法を設計する前に、業務で必要とされる情報や条件を整理して分析する作業である。',
  },
] as const;
const cases = [1, 0, 2, 3] as const;

export const legacy2018SpringAm47Definition: GenerationDefinition = {
  source: '2018h30h-fe-am-47',
  title: 'ソフトウェア方式設計',
  version: '3.2.0',
  fields: [field('caseIndex', 0, cases.length - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  notes: variableNotes + ' 2018春問47の肯定の作業選択と四肢を維持する。候補0はソフトウェア全体と構成要素を定める方式設計。共通フレーム2013およびJIS X 0160:2012の当時の対応を照合した。候補1〜3は仕様合意、命令単位に近い設計、図表による要求分析を問う。受注・出荷の例は独立執筆である。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= cases.length)
      throw Error('PARAMETER_CONSTRAINT');
    const correctIndex = cases[caseIndex];
    const { focus, reason } = work[correctIndex];
    const otherExplanations = work.filter(other => other.focus !== focus)
      .map(other => `${other.focus}ときは、${other.reason}`);
    return {
      prompt: [p(`受注から出荷までを支援するソフトウェアを開発する。${focus}ときに適切な作業はどれか。`)],
      choices: strings(work.map(({ choice }) => choice)),
      correctIndex,
      explanation: [`${focus}ときは、${reason}`, ...otherExplanations].join(''),
    };
  },
};
