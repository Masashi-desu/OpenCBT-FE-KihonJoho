import { field, p, strings, type GenerationDefinition, variableNotes } from './definition';

const scopes = [
  '企画プロセスで',
  '要件定義プロセスで業務要件として',
  '要件定義プロセスで業務をシステム化するための機能要件・非機能要件として',
  'ソフトウェア実装プロセスでソフトウェア要件として',
] as const;
const answerIndices = [2, 0, 1, 3] as const;
const labels = 'アイウエ';
const scenarios = [
  {
    name: '市立図書館の貸出システム',
    choices: [
      '新しい貸出業務の流れ，窓口で受け取る利用者情報と渡す貸出票，貸出承認を担当する者の責任と権限，利用者ごとの貸出制限。',
      '貸出業務を支える予約照会機能とその開発方式，日々の運用手順やサービス停止から復旧するまでに許容される時間。',
      '来館者の待ち時間を短くするという運営目標を達成するために，予約と貸出の案内が分断されている業務を見直したいという要求。',
      '貸出処理ソフトウェアの貸出登録機能と処理できる件数，稼働させる基本ソフトウェアの条件，蔵書台帳とのデータ交換の取決め，当該ソフトウェアの起動や版更新の方法。',
    ],
  },
  {
    name: '卸売会社の返品受付システム',
    choices: [
      '返品を受け付けて返金を承認する業務の流れ，受領する返品伝票と発行する受付票，担当者の権限や返品期限などの業務ルール。',
      '返品業務を実現する注文照会機能とその開発方式，担当者による日々の運用手順，障害時に許容される復旧までの時間。',
      '返品処理にかかる費用を減らすという経営目標を達成するために，営業所ごとに別々に行っている受付を統一したいという要求。',
      '返品受付ソフトウェアの入力検査機能と一度に処理できる受付件数，稼働環境の制約，売上台帳と連携するためのデータ仕様，当該ソフトウェアの運用と保守の方法。',
    ],
  },
] as const;
const candidateCount = scenarios.length * scopes.length;

export const legacy2015SpringAm66: GenerationDefinition = {
  source: '2015h27h-fe-am-66',
  title: '共通フレーム2013の工程別の要求',
  fields: [field('対象システムと定義する範囲', 0, candidateCount - 1)],
  reference: [0],
  sourceAnswer: 'ウ',
  version: '3.2.0',
  notes: variableNotes + ' 2015年春期の共通表記p.2が指定する2013年版を使う。要件定義の二つの対象と、ソフトウェアに限定した要件を分け、原問の四肢の役割と順序を維持する。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= candidateCount)
      throw Error('PARAMETER_CONSTRAINT');

    const scenario = scenarios[Math.floor(index / scopes.length)];
    const target = index % scopes.length;
    const correctIndex = answerIndices[target];
    return {
      prompt: [p(`${scenario.name}を検討している。共通フレーム2013に基づき，${scopes[target]}定義するものはどれか。`)],
      choices: strings([...scenario.choices]),
      correctIndex,
      explanation: `正解は${labels[correctIndex]}。${scenario.name}について，アは業務の進め方，扱う情報，責任や業務ルールを整理する業務要件。イは業務をシステムで実現する機能と，開発・運用・復旧の条件を定める機能要件・非機能要件。ウは事業の目標に照らしてシステム化で取り組む業務課題や経営上のニーズを定める企画。エはシステムを構成するソフトウェアに対象を絞って機能・能力，動作環境，外部接続，運用・保守の条件を定めるソフトウェア要件である。`,
    };
  },
};
