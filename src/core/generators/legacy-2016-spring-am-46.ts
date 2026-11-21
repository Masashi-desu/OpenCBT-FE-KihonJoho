import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const work = [
  {
    focus: '顧客と仕様を決定する',
    choice: '図書館の職員から意見を聞いて、予約を取り消せる期限など、図書館が利用者に約束する機能や条件を確定する。',
    reason: '顧客の意見を反映し、ソフトウェアで何を実現するかを確定する作業である。',
  },
  {
    focus: 'ソフトウェア方式設計を行う',
    choice: '合意済みの要件を基に、予約受付、貸出状況の照会、通知を担う部分を分け、ソフトウェア全体の大まかな構成と各部分の役割を設計する。',
    reason: '要求を実現するため、ソフトウェアの上位構成と、それを成り立たせる構成要素を定める作業である。',
  },
  {
    focus: '実装直前の処理を詳細に設計する',
    choice: '通知処理の入力検査、条件分岐、記録更新の手順を、コードの各命令に落とし込める粒度まで定める。',
    reason: '上位構成の中の一つの処理について、実際に記述する命令へ展開できる細かさまで設計する作業である。',
  },
  {
    focus: '要求内容を図表に整理して分析する',
    choice: '利用者が挙げた予約業務の要求を図や一覧に表し、実現方法を決める前に、作業ごとに必要な情報や条件を順に掘り下げる。',
    reason: '要求を整理し、何が必要かを段階的に具体化する作業である。',
  },
] as const;
const cases = [1, 0, 2, 3] as const;

export const legacy2016SpringAm46Definition: GenerationDefinition = {
  source: '2016h28h-fe-am-46',
  title: 'ソフトウェア方式設計',
  version: '3.2.0',
  fields: [field('caseIndex', 0, cases.length - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  notes: variableNotes + ' IPA問46の肯定の作業選択、要求の合意・上位構成と構成要素・実装直前の詳細設計・図表による要求分析の4肢を維持する。候補0の方式設計は共通フレーム2013とJIS X 0160:2012に対応する。候補1〜3は要求段階の異なる作業と詳細設計を区別して問う。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= cases.length)
      throw Error('PARAMETER_CONSTRAINT');
    const correctIndex = cases[caseIndex];
    const { focus, reason } = work[correctIndex];
    const otherExplanations = work.filter(other => other.focus !== focus)
      .map(other => `${other.focus}ときは、${other.reason}`);
    return {
      prompt: [p(`図書館の予約サービスを開発する。${focus}ときに適切な作業はどれか。`)],
      choices: strings(work.map(({ choice }) => choice)),
      correctIndex,
      explanation: [`${focus}ときは、${reason}`, ...otherExplanations].join(''),
    };
  },
};
