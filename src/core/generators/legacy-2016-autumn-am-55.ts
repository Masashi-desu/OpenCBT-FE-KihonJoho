import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const virtual = '東西の拠点にいる受付担当者が、共通の受付システムで依頼を受ける。利用者はどの拠点の担当者が応じるかを選ばず、同じ窓口へ連絡する。';
const virtualRemote = '各地の事業所や自宅にいる受付担当者が、共通の問合せフォームに届いた依頼を処理する。利用者は担当者の勤務場所を意識せずに依頼できる。';
const otherChoices = [
  '窓口専任の担当を置かず、営業や開発の担当者が、それぞれの通常業務と併せて問合せに対応する。',
  '複数拠点の受付担当者を本社に集め、全拠点からの依頼をそこで処理する。各拠点で窓口を維持する費用や、拠点をまたぐ引継ぎの負担を減らす。',
  '各事業所の利用者の近くに、その事業所の依頼を受ける窓口を置き、利用者が現地で相談できるようにする。',
];
const cases = [
  { term: 'バーチャル・サービスデスク', choiceIndex: 0, context: '', virtualChoice: virtual },
  { term: '中央サービスデスク', choiceIndex: 2, context: '', virtualChoice: virtual },
  { term: 'ローカル・サービスデスク', choiceIndex: 3, context: '', virtualChoice: virtual },
  { term: 'バーチャル・サービスデスク', choiceIndex: 0, context: '新しい社内申請システムに関する問合せ窓口を設ける。', virtualChoice: virtualRemote },
] as const;
const reasons = [
  'バーチャル・サービスデスクでは、受付担当者が離れた場所で働いていても、利用者は共通の窓口から依頼できる。',
  '兼任の可否は担当者の職務の決め方であり、それだけでは受付の配置や窓口のつながりは分からない。',
  '中央サービスデスクでは、物理的に集約した担当者が複数拠点の利用者を受け持つ。',
  'ローカル・サービスデスクでは、利用者の近くに窓口を置いて、その場所の依頼を受ける。',
];

export const legacy2016AutumnAm55Definition: GenerationDefinition = {
  source: '2016h28a-fe-am-55',
  title: 'ITIL 2011のサービスデスク',
  version: '3.2.0',
  fields: [field('caseIndex', 0, cases.length - 1)],
  reference: [0],
  sourceAnswer: 'ア',
  notes: variableNotes + ' ITIL 2011のサービスデスク組織を問う肯定の説明選択・4択を維持する。原肢の仮想、職務兼任、物理的集約、利用者に近い配置を独立作成した事例へ置き換える。候補0・3は異なる受付条件で仮想、候補1は中央、候補2はローカルを問う。兼任は配置の分類としない。解説は肢順に依存しない。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= cases.length)
      throw Error('PARAMETER_CONSTRAINT');
    const { term, choiceIndex, context, virtualChoice } = cases[caseIndex];
    return {
      prompt: [p(`${context}ITIL 2011のサービスデスク組織のうち、${term}に当たる例はどれか。`)],
      choices: strings([virtualChoice, ...otherChoices]),
      correctIndex: choiceIndex,
      explanation: [reasons[choiceIndex],
        ...reasons.filter((_, index) => index !== choiceIndex),
        'ITILはInformation Technology Infrastructure Libraryの略である。'].join(''),
    };
  },
};
