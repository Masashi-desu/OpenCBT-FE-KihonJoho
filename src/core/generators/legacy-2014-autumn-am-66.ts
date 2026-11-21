import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const activities = [
  {
    name: '利害関係者の識別',
    choice: '計画から導入、運用、廃止までの各時期について、施設管理者、窓口職員、記録の引継ぎ先などのうち、誰に検討へ参加してもらうかを洗い出す。',
    explanation: 'システムの各時期に関わる人や組織を把握する作業である。',
  },
  {
    name: '要件の評価',
    choice: 'すでに集めた要件を突き合わせ、同じ予約に異なる取消期限が指定されている箇所や、期限の起点が不明な箇所を見直し、互いに矛盾しない記述へ整理する。',
    explanation: '収集済みの要件を見直し、曖昧さや不整合のない形に整える作業である。',
  },
  {
    name: '要件の合意',
    choice: '両立しない取消ルールや実現できない受付条件に対してまとめた対応案を各部門へ説明し、採用する案について関係者の了承を得る。',
    explanation: '両立しない要望や実現できない条件への対応について、関係者に説明し、了承を得る作業である。',
  },
  {
    name: '要件の識別',
    choice: '利用者や窓口職員に聞き取りを行い、必要な機能や守るべき利用条件、申込みから利用当日の受付までの流れを、聞き漏らしがないように把握する。',
    explanation: '関係者から必要なことを聞き出し、制約や利用時の流れも明らかにする作業である。',
  },
] as const;
const cases = [3, 0, 1, 2] as const;

export const legacy2014AutumnAm66Definition: GenerationDefinition = {
  source: '2014h26a-fe-am-66',
  title: '要件定義プロセスの活動',
  version: '3.2.0',
  fields: [field('caseIndex', 0, cases.length - 1)],
  reference: [0],
  sourceAnswer: 'エ',
  notes: variableNotes + ' 2014秋問66の肯定の作業選択と、原順の四肢の役割を維持する。候補0は共通フレーム2013の要件の識別。候補1〜3は利害関係者の識別、要件の評価、要件の合意を問う。自治体の体育館予約は独立執筆の事例で、規格・刊行物の記述は再録しない。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= cases.length)
      throw Error('PARAMETER_CONSTRAINT');

    const correctIndex = cases[caseIndex];
    const selected = activities[correctIndex];
    const explanation = [selected, ...activities.filter(activity => activity !== selected)]
      .map(activity => `${activity.name}は、${activity.explanation}`)
      .join('');
    return {
      prompt: [p(`ある自治体が、地域の体育館に新しい予約システムを導入する。共通フレーム2013では、要件定義プロセスの活動に、利害関係者の識別、要件の識別、要件の評価、要件の合意がある。この例で「${selected.name}」に当たる作業はどれか。`)],
      choices: strings(activities.map(activity => activity.choice)),
      correctIndex,
      explanation,
    };
  },
};
