/** IPA 2010 FE autumn p.13 and key; JIS Z 8521:1999 / ISO 9241-11:1998. */
export const autumn2010UsabilityReview = {
  source: '2010h22a-fe-am-27',
  officialAnswer: 'ア',
  commonContext: [
    /図書館で開館中に貸出窓口の職員が端末を使って本の貸出を登録/,
    /JIS Z 8521:1999/,
    /貸出を正しく終えられるか（有効さ）/,
    /時間や手間（効率）/,
    /不快感の少なさ.*端末の使用をどれだけ好ましく受け止めたか（満足度）/,
  ],
  baselineGoal: '端末を利用した窓口の職員の満足度を評価したい。 この目的に最も適した方法はどれか。',
  methods: [
    {
      choice: 'インタビュー法',
      signals: [/端末を利用した窓口の職員の満足度を評価/],
      rationale: /端末を使ったときの受け止め方を直接尋ね.*満足度の評価/,
    },
    {
      choice: 'ヒューリスティック評価',
      signals: [/試作段階/, /利用者を集める前/, /画面設計に詳しい評価者/, /経験則/],
      rationale: /評価者が.*経験則に照らし.*点検/,
    },
    {
      choice: 'ユーザビリティテスト',
      signals: [/窓口の職員に.*決められた貸出課題/, /観察しながら/, /完了できたかと所要時間/],
      rationale: /利用者に実際の課題.*観察・計測.*利用後の質問を組み合わせれば満足度も調べられる/,
    },
    {
      choice: 'ログデータ分析法',
      signals: [/運用開始後/, /操作記録を集計/, /前の画面に戻る操作/, /日ごとの傾向/],
      rationale: /蓄積された操作記録.*操作傾向.*気持ちは直接分からない/,
    },
  ],
  cases: [
    { values: [0], truth: [true, false, false, false] },
    { values: [1], truth: [false, true, false, false] },
    { values: [2], truth: [false, false, true, false] },
    { values: [3], truth: [false, false, false, true] },
  ],
} as const;
