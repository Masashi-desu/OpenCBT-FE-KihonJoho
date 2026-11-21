import { field, p, strings, type GenerationDefinition, variableNotes } from './definition';

const models = ['ローカル', '中央', 'バーチャル'] as const;
const answerIndices = [1, 0, 2] as const;
const labels = 'アイウエ';
const organizations = [
  {
    context: '小売チェーンが店舗端末に関する問合せの受付体制を検討している。',
    choices: [
      '各店舗の担当者を二つの受付センターに移し，センター内で人員を状況に合わせて配分して，特売日に集中する多数の電話に対応する。',
      '店員が勤務する施設内に相談席を置く。地域ごとの使い慣れた言葉や店舗の接客慣行に合わせて案内し，重要な利用者には専任担当を付ける。',
      '異なる地域の販売支援部門にいる担当者を受付システムで結び，どの店舗からも共通番号にかければ，同じ窓口として支援を受けられるようにする。',
      '別々の拠点で働く担当者全員の勤務や権限を本社がまとめて管理し，各人が統一した手順に従って応対するようにする。',
    ],
  },
  {
    context: '複数の博物館を運営する組織が展示端末の相談窓口を整備している。',
    choices: [
      '各館にいた受付担当を一つの支援センターに集め，来館の多い日に人員の割当てを調整して，各館から重なる連絡を処理する。',
      '展示係が働く場所の近くに相談カウンターを設け，その地域の言葉や案内の慣習に通じた職員が応対する。優先支援を受ける利用者には専任の担当を割り当てる。',
      '異なる地域にある展示支援部門と設備部門の担当者が通信網で受付情報を共有し，各館の職員は共通ポータルの一つの窓口で相談を続けられる。',
      '各所に分かれた担当者を含め，勤務表や判断の権限を運営本部が一括で決め，各担当者が共通の方針で支援するようにする。',
    ],
  },
] as const;
const candidateCount = organizations.length * models.length;

export const legacy2013SpringAm55: GenerationDefinition = {
  source: '2013h25h-fe-am-55',
  title: 'サービスデスク組織の構造と特徴',
  fields: [field('サービスの場面と問う配置形態', 0, candidateCount - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  version: '3.2.0',
  notes: variableNotes + ' 原問順の物理集約、利用者近接、分散担当者による共通受付、運営指揮の中央統括を保持。問う配置形態は前の三つに限り、中央統括は全入力で誤答とする。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= candidateCount)
      throw Error('PARAMETER_CONSTRAINT');

    const organization = organizations[Math.floor(index / models.length)];
    const modelIndex = index % models.length;
    const correctIndex = answerIndices[modelIndex];
    return {
      prompt: [p(`${organization.context}次の説明のうち，${models[modelIndex]}サービスデスクの特徴に当たるものはどれか。`)],
      choices: strings([...organization.choices]),
      correctIndex,
      explanation: `正解は${labels[correctIndex]}。アの中央型は担当者を物理的に集約して，人数の調整や多数の連絡に対応しやすくする。イのローカル型は利用者の近くで応対する配置で，言語や地域の慣習に合わせやすく，重要な利用者への専任対応にも使える。ウのバーチャル型は離れた担当者を通信で結び，利用者からは一つの窓口に見える。エが示すのは運営上の中央統括で，担当者の配置や利用者側の受付の仕組みまでは決まらない。`,
    };
  },
};
