import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const alternatives = [
  {
    term: '企業資源計画（ERP）',
    choice: '本社が各部門の人員・資金・設備の利用予定を一つの計画にまとめ、余裕のある部門と不足する部門の間で配分を調整する。',
    reason: '経営資源を全社で配分し、余りや不足を抑える考え方である。ERPはEnterprise Resource Planningの略である。',
  },
  {
    term: 'コアコンピタンス',
    choice: '加工担当者と材料設計者が培った成形技術は、他社にまねしにくく、軽くて丈夫な製品を提供できるという競争上の強みになっている。',
    reason: '顧客に価値を提供し、競争で自社を優位にする組織の能力である。この例では、軽さと丈夫さを両立できる独自の成形技術が当てはまる。',
  },
  {
    term: '業務プロセスの再設計（BPR）',
    choice: '部門間で順に引き継いでいた受注・出荷を一つのチームが担う流れに作り直し、待ち時間と処理費を大幅に減らしながら、誤出荷の削減と配達希望への対応を目指す。',
    reason: '業務の流れそのものを作り直し、成果の大幅な改善を目指す。BPRはBusiness Process Reengineeringの略である。',
  },
  {
    term: 'ベンチマーキング',
    choice: '納入実績に優れる他社を選び、注文から納品までの所要日数や作業の進め方を自社と突き合わせ、違いや参考になる点を調べる。',
    reason: '優れた比較先を選んで数値や手順を自社と比べ、改善の手掛かりを得る方法である。',
  },
] as const;
const cases = [1, 0, 2, 3] as const;

export const legacy2019SpringAm67Definition: GenerationDefinition = {
  source: '2019h31h-fe-am-67',
  title: 'コアコンピタンス',
  version: '3.2.0',
  fields: [field('caseIndex', 0, cases.length - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  notes: variableNotes + ' IPA問67の「用語に対応する説明を選ぶ」肯定の4択を維持する。4肢を独立作成した部品メーカーの例に置き換える。候補0はコアコンピタンスを問う改変基準で、候補1〜3は本文の対象を他の肢の概念へ切り替える。基準の肢順は原問と対応し、解説は肢の表示順に依存しない。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= cases.length)
      throw Error('PARAMETER_CONSTRAINT');
    const correctIndex = cases[caseIndex];
    const { term, reason } = alternatives[correctIndex];
    const otherExplanations = alternatives.filter(other => other.term !== term)
      .map(other => `${other.term}は、${other.reason}`);
    return {
      prompt: [p(`ある部品メーカーを例に、企業経営で用いる${term}の説明として、適切なものはどれか。`)],
      choices: strings(alternatives.map(({ choice }) => choice)),
      correctIndex,
      explanation: [`${term}は、${reason}`, ...otherExplanations].join(''),
    };
  },
};
