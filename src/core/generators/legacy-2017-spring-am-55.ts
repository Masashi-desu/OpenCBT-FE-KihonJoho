import { field, p, strings, type GenerationDefinition, variableNotes } from './definition';

const terms = ['可用性', '有効性', 'サービス継続', 'サービスマネジメント'] as const;
const labels = 'アイウエ';
const services = [
  {
    name: '受注サービス',
    choices: [
      '受注サービス全体やその登録機能について，利用部門と取り決めた受付の開始時刻や時間帯に，それぞれ必要な処理を行えること。',
      '予定していた受注ミス対策をどこまで実行し，目標とした訂正件数の削減をどこまで達成できたかの度合い。',
      '水害などで受付が大きく妨げられるおそれを洗い出し，障害時も約束した受付水準を保てるよう備え，対応する力。',
      '利用部門が求める受注サービスに向け，計画した仕組みの設計から稼働の切替え，提供と見直しまで，担当者の活動と設備を取りまとめる力と手順。',
    ],
  },
  {
    name: 'オンライン教材の配信サービス',
    choices: [
      '教材配信全体やその認証機能について，受講者と約束した公開時刻や利用時間帯に，それぞれ閲覧や本人確認を行えること。',
      '予定していた配信ルールの見直しをどこまで実施し，目標とした教材の誤配信削減をどれだけ達成したかの度合い。',
      '長期停電などで教材が届かなくなる危険を想定し，実際に起きたときも合意した配信水準を維持できるよう対策を動かす力。',
      '受講者が求める配信を実現するため，配信方式の設計，新旧設備の切替え，日々の提供と改善を通じて，運営担当者の作業と機器を管理する力と手順。',
    ],
  },
] as const;
const candidateCount = services.length * terms.length;

export const legacy2017SpringAm55: GenerationDefinition = {
  source: '2017h29h-fe-am-55',
  title: 'サービスマネジメントシステムの用語',
  fields: [field('サービスと問う用語', 0, candidateCount - 1)],
  reference: [0],
  sourceAnswer: 'ア',
  version: '3.2.0',
  notes: variableNotes + ' JIS Q 20000-1:2012の四概念を独立した事例で示す。合意した時点・期間に機能を使える能力、計画の実行と結果の達成度、重大な事象・リスクへの備えと対応、提供者の活動と資源の管理を区別する。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= candidateCount)
      throw Error('PARAMETER_CONSTRAINT');

    const service = services[Math.floor(index / terms.length)];
    const correctIndex = index % terms.length;
    return {
      prompt: [p(`${service.name}のサービスマネジメントシステム（SMS）でいう「${terms[correctIndex]}」に当たるものはどれか。`)],
      choices: strings([...service.choices]),
      correctIndex,
      explanation: `正解は${labels[correctIndex]}。${service.name}で，アは取り決めた利用時間にサービスやその一部が必要な働きをする可用性。イは予定した取組とその狙いを実現した度合いである有効性。ウは重大な中断の危険や発生した事象に対処し，合意した水準で提供を続けるサービス継続。エは求められるサービスを実現するよう，設計から稼働への切替え，提供，改善まで，提供者の作業と資源を管理するサービスマネジメントである。SMSはService Management Systemの略で，サービスマネジメントの活動を管理する仕組みを指す。`,
    };
  },
};
