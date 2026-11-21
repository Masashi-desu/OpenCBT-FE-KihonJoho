import { DataError } from '../errors';
import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const scenarios = [
  {
    asset: '図書館の利用者台帳',
    risk: '担当外の職員が利用者の個人情報を閲覧できてしまう',
    objective: '個人情報を閲覧できる職員を業務上必要な担当者に絞る',
    measure: '閲覧権限を職務ごとに割り当てる運用',
  },
  {
    asset: '倉庫の在庫台帳',
    risk: '誤入力によって実際の在庫と異なる数量が確定する',
    objective: '確定する在庫数量を実際の数量と一致させる',
    measure: '入力担当者とは別の職員が確定前に数量を照合する手順',
  },
  {
    asset: '窓口の予約受付システム',
    risk: '受付に使う機器が故障して予約を受け付けられなくなる',
    objective: '機器の故障があっても予約受付を再開できるようにする',
    measure: '受付処理を予備の機器へ切り替える仕組み',
  },
];

const orders = ['①→②→③', '①→③→②', '②→③→①', '③→②→①'];
const generalSteps = [
  '採用する対策とその選定理由などを適用宣言書にまとめる。',
  '対処するリスクについて，管理上の目標と，それを満たすために採用する対策を選ぶ。',
  '想定される被害とその起こりやすさを調べ，決めてある基準に照らして対処すべきリスクを判定する。',
];

export const legacy2008SpringAm69Definition: GenerationDefinition = {
  source: '2008h20h-fe-am-69',
  title: 'ISMSを確立するときの三つの作業の順序',
  sourceAnswer: 'エ',
  version: '3.7.0',
  fields: [field('ISMSを確立する場面', 0, scenarios.length)],
  reference: [0],
  answerVariation: 'fixed',
  notes: variableNotes + ' 原冊子p.29。JIS Q 27001:2006で扱うISMS確立時の三作業の相対順序を四択で問う。'
    + '確立する場面に応じて対象資産・リスク・管理目的・対策を変える。三作業の前後関係と番号は当時版および原問の条件として固定する。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index > scenarios.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2008年度春期旧午前問69の場面指定が範囲外です');
    }

    const example = scenarios[index - 1];
    const heading = 'JIS Q 27001:2006で扱うISMSの確立について，次の①〜③の作業を行う順序はどれか。';
    const steps = example ? [
      example.measure + 'を採る理由などとともに，選んだ対策を適用宣言書にまとめる。',
      example.objective + 'ことを目標として定め，' + example.measure + 'を対策に選ぶ。',
      example.risk + '場合に生じる被害とその起こりやすさを調べ，基準に照らして対処が必要かを判定する。',
    ] : generalSteps;
    const explanation = '③では被害の影響や起こりやすさを分析し，基準に照らして評価する。'
      + 'その評価を踏まえて②の管理目的と対策を選び，選定結果や理由を①の適用宣言書にまとめる。'
      + '設問の三つの作業の相対順序は③→②→①になる。';
    return {
      prompt: [
        p(example ? example.asset + 'を対象にISMSを確立する。' + heading : heading),
        ...steps.map((step, position) => p('①②③'[position] + '　' + step)),
      ],
      choices: strings(orders),
      correctIndex: 3,
      explanation: explanation + (example ? ' この場面では，' + example.measure + 'を選ぶ前に，まず発生の見込みと被害の程度を確かめる。' : ''),
    };
  },
};
