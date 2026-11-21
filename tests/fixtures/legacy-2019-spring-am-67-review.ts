// Independent observations of the official choice roles and the conditions
// preserved by the newly authored examples. See the supplementary review.
export const springAm67Review = {
  paperPage: 30,
  answerPage: 1,
  sourceNumber: 67,
  sourceKey: 'イ',
  alternatives: [
    {
      label: 'ア',
      term: '企業資源計画（ERP）',
      observations: [/各部門の人員・資金・設備/, /一つの計画/, /部門の間で配分を調整/],
      explanation: /経営資源を全社で配分.*Enterprise Resource Planning/,
    },
    {
      label: 'イ',
      term: 'コアコンピタンス',
      observations: [/培った成形技術/, /他社にまねしにくく/, /軽くて丈夫な製品を提供/, /競争上の強み/],
      explanation: /顧客に価値を提供.*自社を優位にする組織の能力/,
    },
    {
      label: 'ウ',
      term: '業務プロセスの再設計（BPR）',
      observations: [/部門間で順に引き継いでいた受注・出荷/, /一つのチームが担う流れに作り直し/, /待ち時間と処理費を大幅に減らし/, /誤出荷の削減と配達希望への対応/],
      explanation: /業務の流れそのものを作り直し.*成果の大幅な改善.*Business Process Reengineering/,
    },
    {
      label: 'エ',
      term: 'ベンチマーキング',
      observations: [/納入実績に優れる他社/, /所要日数/, /作業の進め方/, /自社と突き合わせ/],
      explanation: /優れた比較先.*数値や手順を自社と比べ/,
    },
  ],
  cases: [
    { values: [0], term: 'コアコンピタンス', truth: [false, true, false, false] },
    { values: [1], term: '企業資源計画（ERP）', truth: [true, false, false, false] },
    { values: [2], term: '業務プロセスの再設計（BPR）', truth: [false, false, true, false] },
    { values: [3], term: 'ベンチマーキング', truth: [false, false, false, true] },
  ],
};
