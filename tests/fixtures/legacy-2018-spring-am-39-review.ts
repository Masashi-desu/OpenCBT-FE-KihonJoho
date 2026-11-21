// Reviewed against IPA's booklet and answer table and the independent sources
// in the supplementary source review. This fixture imports no generator data.
export const springAm39Review = {
  questionNumber: 39,
  edition: 'JIS Q 27000:2014',
  sourceKey: 'ア',
  labels: ['ア', 'イ', 'ウ', 'エ'],
  choices: ['真正性', '信頼性', '責任追跡性', '否認防止'],
  criteria: [
    {
      observations: [/提供元として甲社/, /実際に.*提供しているのも甲社/, /表示上の提供元と実際の提供元が一致/],
      explanation: /身元が一致する性質/,
    },
    {
      observations: [/同じ条件の下/, /複数回の処理/, /所定の承認条件に沿った結果/],
      explanation: /意図どおりに一貫して動作/,
    },
    {
      observations: [/台帳の記載内容が変更/, /後日.*操作記録/, /その変更を実行した担当者を一人に特定/],
      explanation: /行為を後から実行者までたどれる/,
    },
    {
      observations: [/承認していないと主張/, /当事者以外の者が検証できる証拠/, /承認した事実を示せる/],
      explanation: /事実を争っても、検証できる証拠によってその行為を示せる/,
    },
  ],
  cases: [
    { values: [0], expectedTerm: '真正性', truth: [true, false, false, false] },
    { values: [1], expectedTerm: '信頼性', truth: [false, true, false, false] },
    { values: [2], expectedTerm: '責任追跡性', truth: [false, false, true, false] },
    { values: [3], expectedTerm: '否認防止', truth: [false, false, false, true] },
  ],
};
