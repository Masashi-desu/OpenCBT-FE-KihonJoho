import { field, p, strings, type GenerationDefinition, variableNotes } from './definition';

const scopes = [
  '企画プロセスで',
  '要件定義プロセスで業務要件として',
  '要件定義プロセスで業務をシステム化するための機能要件・非機能要件として',
  '開発プロセスのシステム要件定義で',
] as const;
const answerIndices = [2, 0, 1, 3] as const;
const labels = 'アイウエ';
const scenarios = [
  {
    name: '物流会社の配車システム',
    choices: [
      '配車業務で受け付ける配送依頼と発行する作業指示書，申請から出発までの手順，配車を承認する担当者の責任・権限，受付の業務ルール。',
      '配車業務に必要な車両検索機能とその開発方式，日常の運用手順，障害発生から業務を再開するまでに許容される時間。',
      '空車で走る距離を減らすという経営目標を達成するために，営業所ごとに分かれている配車業務をまとめて改善したいという要求。',
      '車載端末を含む配車システム全体の割当機能と同時に扱える車両数，導入・更新・廃止の条件，停止しにくさ，過積載を防ぐ安全条件，運行情報を閲覧できる権限。',
    ],
  },
  {
    name: '工場の温度監視システム',
    choices: [
      '温度点検で受け取る測定票と出力する点検報告書，点検作業の流れ，報告の承認者と担当者の権限，点検を行う時間帯の業務上の制約。',
      '点検業務を支える温度履歴の照会機能とその開発方式，測定値を日々取り込む運用手順，障害で止まったシステムを復旧させるまでの許容時間。',
      '製造設備を止める時間を減らすという事業目標のため，複数の製造ラインで遅れがちな異常の連絡を改善したいという要求。',
      '測定機器と監視端末を含むシステム全体の警報機能と監視できる台数，稼働開始から更新・撤去までの条件，異常の見逃しを抑える信頼性，過熱を防ぐ安全条件と測定値へのアクセス権。',
    ],
  },
] as const;
const candidateCount = scenarios.length * scopes.length;

export const legacy2012AutumnAm66: GenerationDefinition = {
  source: '2012h24a-fe-am-66',
  title: '共通フレーム2007の工程別の要求',
  fields: [field('対象システムと定義する範囲', 0, candidateCount - 1)],
  reference: [0],
  sourceAnswer: 'ウ',
  version: '3.2.0',
  notes: variableNotes + ' 2012年秋期の設問が指定する共通フレーム2007を使う。要件定義の二つの対象と、開発プロセスで定めるシステム全体の要件を区別し、原問の四肢の役割と順序を維持する。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= candidateCount)
      throw Error('PARAMETER_CONSTRAINT');

    const scenario = scenarios[Math.floor(index / scopes.length)];
    const target = index % scopes.length;
    const correctIndex = answerIndices[target];
    return {
      prompt: [p(`${scenario.name}を検討している。共通フレーム2007に基づき，${scopes[target]}定義するものはどれか。`)],
      choices: strings([...scenario.choices]),
      correctIndex,
      explanation: `正解は${labels[correctIndex]}。${scenario.name}について，アは業務手順，入出力，担当者の責任・権限や業務ルールを整理する業務要件。イは業務をシステムで実現する機能と，開発・運用・復旧の条件を定める機能要件・非機能要件。ウは経営・事業の目標に照らして，システムによる改善が必要な業務課題を捉える企画。エは開発プロセスでシステム全体の機能・能力，ライフサイクル，信頼性・安全性・セキュリティを定めるシステム要件である。`,
    };
  },
};
