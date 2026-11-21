import { field, p, strings, type GenerationDefinition, variableNotes } from './definition';

const targetProcesses = [
  'サービスレベル管理',
  'サービス継続及び可用性管理',
  '容量・能力管理',
  'サービスの予算業務及び会計業務',
] as const;
const choiceProcesses = [targetProcesses[1], targetProcesses[0], targetProcesses[2], targetProcesses[3]] as const;
const labels = 'アイウエ';

const services = [
  {
    context: 'IT事業者が配送会社に荷物追跡サービスを提供する。',
    choices: [
      '回線が切れたときに配送状況の照会が使えなくなる可能性と，業務が止まる場合の影響を調べて，リスクの評価結果を記録する。',
      '提供機能を一覧にしたサービスカタログと，照会の応答時間などの目標を定めたSLAを用意し，配送会社と両方の内容を取り決める。',
      '運用要員，照会サーバ，繁忙期の利用実績，増強に使える資金を踏まえ，照会を処理する能力の計画を立て，増強を実施して計画を更新する。',
      '追跡サービスにかかった運用費の実績を予算と比較して報告し，期末までの支出見込みを見直して，見通しに合わせて費用を管理する。',
    ],
  },
  {
    context: '社内の情報システム部門が利用部門に在庫照会サービスを提供する。',
    choices: [
      '停電時に倉庫の在庫を参照できなくなる見込みと，照会を再開できない場合の影響の大きさを見積もり，評価結果を文書に残す。',
      '在庫照会で提供する機能の一覧をサービスカタログにし，利用時間帯などの目標を記したSLAとともに利用部門の合意を得る。',
      '支援担当者，処理装置，棚卸時の照会データ，増設費用に充てられる資金から同時照会数を支える計画を定め，装置への割当てを実施して計画を更新する。',
      '在庫照会の運用費を予算との差が分かる形で報告し，年度末までの費用予測を確かめ，必要に応じて支出を調整する。',
    ],
  },
] as const;
const candidateCount = services.length * targetProcesses.length;

export const legacy2017AutumnAm55: GenerationDefinition = {
  source: '2017h29a-fe-am-55',
  title: 'サービスマネジメントのプロセス別要求',
  fields: [field('提供するサービスと問うプロセス', 0, candidateCount - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  version: '3.2.0',
  notes: variableNotes + ' JIS Q 20000-1:2012の6.1、6.3、6.4、6.5を事実関係の根拠とする。提供者と顧客がカタログ及びSLAの内容について合意することを保持し、社外と社内の顧客に対する事例を用いる。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= candidateCount)
      throw Error('PARAMETER_CONSTRAINT');

    const service = services[Math.floor(index / targetProcesses.length)];
    const target = targetProcesses[index % targetProcesses.length];
    const correctIndex = choiceProcesses.indexOf(target);
    return {
      prompt: [p(`${service.context}サービス提供者が行う作業のうち，${target}の要求事項に当たるものはどれか。`)],
      choices: strings([...service.choices]),
      correctIndex,
      explanation: `正解は${labels[correctIndex]}。アは，提供が止まるリスクを評価して文書に残すサービス継続及び可用性管理。イは，提供者がサービスカタログとSLAを顧客と取り決めるサービスレベル管理。SLA（Service Level Agreement，サービスレベル合意書）には，合意した目標のほか，想定する負荷の特性や例外も示す。ウは，人員・技術・情報・資金を踏まえた計画を実施し維持する容量・能力管理。エは，実績費用の予算との比較，報告，支出見込みの見直しを行うサービスの予算業務及び会計業務である。`,
    };
  },
};
