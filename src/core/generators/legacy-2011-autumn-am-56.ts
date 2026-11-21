import { field, p, strings, type GenerationDefinition, variableNotes } from './definition';

const models = ['ローカル', '中央', 'バーチャル'] as const;
const answerIndices = [1, 0, 2] as const;
const labels = 'アイウエ';
const organizations = [
  {
    context: '製造会社が複数の工場で使う生産管理システムの相談窓口を検討している。',
    choices: [
      '各工場にいた電話担当を一つの施設に移し，人の配置をまとめることで，操業切替え直後に多くの問合せが来ても交替で受け付ける。',
      '作業者のいる工場内に相談窓口を置き，現場で使う言葉や交替勤務の慣習に合わせて案内し，優先支援を受ける重要な利用者には専任の担当を置く。',
      '異なる工場や技術部門に所属する担当者を社内の通信網でつなぎ，作業者はどこにいる担当者が応じても共通の受付番号から支援を受けられるようにする。',
      '複数拠点の要員も含めて本社が全員の業務分担と対応の承認基準を決め，各担当者が同じ規則で相談に応じるようにする。',
    ],
  },
  {
    context: '複数地域で共同配送を行う会社が業務システムの支援を見直している。',
    choices: [
      '各営業所で受けていた電話を少数の支援センターに集め，担当者もそこへ移す。受付が混む時間に応援を回し，多数の相談をさばけるようにする。',
      '利用者が働く配送拠点の建物に受付席を設ける。地域の言葉や荷受けの習慣に合わせて案内し，重要な利用者には個別に専任者を割り当てる。',
      '別々の営業地域や配送部門にいる担当者がネットワークで相談記録を共有し，利用者はどこからでも同じ申込画面の一つの窓口で支援を求める。',
      '離れた場所の担当者を含めた全員について，統括部門が判断権限と応対の手順を一括して管理し，応対の基準をそろえる。',
    ],
  },
] as const;
const candidateCount = organizations.length * models.length;

export const legacy2011AutumnAm56: GenerationDefinition = {
  source: '2011h23a-fe-am-56',
  title: 'サービスデスクの組織構造',
  fields: [field('支援する業務と問う配置形態', 0, candidateCount - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  version: '3.2.0',
  notes: variableNotes + ' 人員の物理的集約、利用者への近さ、分散している担当者による共通窓口と、中央の運営上の統括を原問順で区別する。統括方法は配置の型を特定しないため、問う対象は三つの配置に限る。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= candidateCount)
      throw Error('PARAMETER_CONSTRAINT');

    const organization = organizations[Math.floor(index / models.length)];
    const modelIndex = index % models.length;
    const correctIndex = answerIndices[modelIndex];
    return {
      prompt: [p(`${organization.context}次のうち，サービスデスクの構造と特徴が${models[modelIndex]}サービスデスクに当てはまるものはどれか。`)],
      choices: strings([...organization.choices]),
      correctIndex,
      explanation: `正解は${labels[correctIndex]}。アは受付担当を一つ又は少数の施設にまとめ，人員を配分して多くの問合せに対応する中央型。イは利用者の近くで，言語・慣習に合わせた案内や重要な利用者への専任対応ができるローカル型。ウは異なる場所の担当者が通信で協力し，利用者に一つの受付を示すバーチャル型。エは分散した担当者を本部が指揮する方法を述べ，利用者との距離や窓口の見え方は示していない。`,
    };
  },
};
