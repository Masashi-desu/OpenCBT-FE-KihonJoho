// Independent observation of the four roles and source order on IPA p.28.
export const springAm66Review = {
  questionPage: 28,
  answerPage: 1,
  sourceNumber: 66,
  sourceKey: 'エ',
  alternatives: [
    {
      label: 'ア',
      term: '環境保全事業の資金調達',
      mustExpress: [/環境対策/, /投資家/, /資金を募る/],
      explanationMustExpress: /投資家から事業資金を得る/,
    },
    {
      label: 'イ',
      term: 'タイプI環境ラベルの国際規格',
      mustExpress: [/製品/, /第三者/, /ラベルの表示/, /標準化/],
      explanationMustExpress: /第三者認証に関する規格.*エコマーク.*制度の一例/,
    },
    {
      label: 'ウ',
      term: 'グリーン電力証書の仕組み',
      mustExpress: [/再生可能エネルギー/, /環境価値/, /証書/, /電気とは別に取引/],
      explanationMustExpress: /電気そのものとは別に.*環境価値を証書として取引/,
    },
    {
      label: 'エ',
      term: 'グリーン調達',
      mustExpress: [/品質/, /予算/, /品物やサービス/, /環境への影響が小さい/, /低減に取り組む供給者/, /買い入れる/],
      explanationMustExpress: /品質と価格.*購入対象の環境への影響.*供給者による改善/,
    },
  ],
  cases: [
    { values: [0], term: 'グリーン調達', truth: [false, false, false, true] },
    { values: [1], term: '環境保全事業の資金調達', truth: [true, false, false, false] },
    { values: [2], term: 'タイプI環境ラベルの国際規格', truth: [false, true, false, false] },
    { values: [3], term: 'グリーン電力証書の仕組み', truth: [false, false, true, false] },
  ],
};
