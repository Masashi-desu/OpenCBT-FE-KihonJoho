import { field, list, p, strings, type GenerationDefinition, variableNotes } from './definition';

const recoveryCases = [
  {
    premise: '事業継続計画では，インシデントの発生から次のいずれかを達成するまでの時間をあらかじめ定める。',
    milestones: [
      '止まった製品の供給やサービスの提供を再開できる。',
      '中断した業務をもう一度行える。',
      '業務に必要な人員，設備，情報などを再び使える。',
    ],
  },
  {
    premise: '部品メーカーでは，浸水による操業停止に備えて事業継続計画を作った。災害の発生後，次のいずれかを達成するまでの時間をこの計画で定める。',
    milestones: [
      '代替の工場から製品の出荷を再開できる。',
      '取引先ごとの出荷日を調整する業務を再開できる。',
      '品質の確認に使う検査機器と検査担当者を配置できる。',
    ],
  },
  {
    premise: '予約サービスを運営する会社が，停電に備えた事業継続計画を作った。停電の発生後，次のいずれかを達成するまでの時間をこの計画で定める。',
    milestones: [
      '代替回線を使って利用者から予約を受けられる。',
      '利用者への予約結果の連絡業務を再開できる。',
      '業務で必要な予約内容を担当者が予備の端末から参照できる。',
    ],
  },
  {
    premise: '決済事業者は，拠点の設備故障を想定した事業継続計画を作った。故障の発生後，次のいずれかを達成するまでの時間をこの計画で定める。',
    milestones: [
      '予備拠点から加盟店の決済を受け付けられる。',
      '加盟店向けに取引結果を照合する作業を再開できる。',
      '決済処理に必要な通信設備を再び使える。',
    ],
  },
] as const;

export const legacy2019AutumnAm57: GenerationDefinition = {
  source: '2019r01a-fe-am-57',
  title: '事業継続計画の復旧指標',
  fields: [field('インシデントと復旧対象', 0, recoveryCases.length - 1)],
  reference: [0],
  sourceAnswer: 'エ',
  version: '3.2.0',
  answerVariation: 'fixed',
  notes: variableNotes + ' 計画上の時間であることを明示し，事象発生を起点に，製品・サービス，業務，資源の三種類を原問順に置く。用語と各肢の役割を維持するため正答はRTOに固定する。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= recoveryCases.length)
      throw Error('PARAMETER_CONSTRAINT');

    const recovery = recoveryCases[index];
    return {
      prompt: [
        p(recovery.premise + ' この時間を表す用語はどれか。'),
        list([...recovery.milestones], true),
      ],
      choices: strings(['MTBF', 'MTTR', 'RPO', 'RTO']),
      correctIndex: 3,
      explanation: '正解はエ。RTO（Recovery Time Objective，目標復旧時間）は，事象の発生を起点に，製品・サービスや業務を再開し，又は必要な資源を使えるようにするまでの，計画上の目標時間である。アのMTBF（Mean Time Between Failures，平均故障間隔）は，故障と次の故障の間の稼働時間を平均したもの。イのMTTR（Mean Time To Repair又はMean Time To Recovery，平均修復・復旧時間）は，修復や復旧の実績から求める平均。ウのRPO（Recovery Point Objective，目標復旧時点）は，復元するデータをいつの状態まで戻すかを定める。',
    };
  },
};
