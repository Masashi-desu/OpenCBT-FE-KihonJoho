import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const alternatives = [
  {
    term: '脆弱性',
    choice: '予備電源がなく、停電すると文書管理システムが停止してしまう設備上の弱点。',
    reason: 'ここでは、停電に備える仕組みが不足しているという弱点である。',
  },
  {
    term: 'リスクレベル',
    choice: 'システムが停止する見込みと、停止した場合に業務へ及ぶ影響を見積もり、双方を考慮して「高」などの段階で表した大きさ。',
    reason: '事象の起こりやすさと、起きた場合の影響を踏まえて評価するリスクの大きさである。両者を掛け算するなどの特定の算出方法は前提にしていない。',
  },
  {
    term: 'リスクへの対応の優先順位',
    choice: '対策が必要な事象を、業務の締切や対策に着手できる時期も考慮して、どれから対応するかを決めた順番。',
    reason: '対応を始める順序である。リスクの大きさが同じでも、業務上の期限などによって対応の順序を決めることがある。',
  },
  {
    term: 'リスク基準',
    choice: '業務上許せる停止時間など、リスクの分析結果と照合し、対応の必要性を判断するために組織があらかじめ定めた目安。',
    reason: 'リスクを受容できるかなどを判断するときに照らし合わせる目安である。',
  },
] as const;
const cases = [1, 0, 2, 3] as const;

export const legacy2019SpringAm41Definition: GenerationDefinition = {
  source: '2019h31h-fe-am-41',
  title: 'JIS Q 27000:2014のリスクレベル',
  version: '3.2.0',
  fields: [field('caseIndex', 0, cases.length - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  notes: variableNotes + ' IPA問41で指定されたJIS Q 27000:2014と肯定の説明選択・4択を維持する。規格定義から独立して書き下ろした例に置き換える。候補0はリスクレベルを問う。候補1〜3は脆弱性、対応の優先順位、リスク基準を問う。対応の優先順位は評価後に順序を決める概念であり、2014年版の定義用語とは表示しない。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= cases.length)
      throw Error('PARAMETER_CONSTRAINT');
    const correctIndex = cases[caseIndex];
    const { term, reason } = alternatives[correctIndex];
    const otherExplanations = alternatives.filter(other => other.term !== term)
      .map(other => `${other.term}は、${other.reason}`);
    return {
      prompt: [p(`JIS Q 27000:2014を参照し、文書管理システムのリスクを考える。${term}に当たるものはどれか。`)],
      choices: strings(alternatives.map(({ choice }) => choice)),
      correctIndex,
      explanation: [`${term}は、${reason}`, ...otherExplanations].join(''),
    };
  },
};
