// Independent observations of the 2018 paper and contemporary source
// references. This fixture does not reuse the 2016 source or test data.
export const springAm47Review = {
  questionNumber: 47,
  sourceKey: 'イ',
  choiceRoles: ['仕様合意', '方式設計', '詳細設計', '要求分析'],
  roleEvidence: [
    [/依頼元の物流担当者に意見を聞き/, /締切時刻/, /翌営業日扱いにする仕様を決める/],
    [/合意した要件を基に/, /注文の取込み、在庫引当て、倉庫への出荷指示を担う構成要素/, /ソフトウェア全体の構成/],
    [/注文の各行に対応する在庫数/, /不足なら保留/, /コードの個々の命令を書ける細かさ/],
    [/要求を業務の流れ図にまとめ/, /作業を段階に分け/, /必要な入力情報と条件を掘り下げる/],
  ],
  cases: [
    { value: 0, focus: 'ソフトウェア方式設計を行う', role: '方式設計', truth: [false, true, false, false] },
    { value: 1, focus: '利用側と仕様を確定する', role: '仕様合意', truth: [true, false, false, false] },
    { value: 2, focus: '処理手順を実装できる粒度まで設計する', role: '詳細設計', truth: [false, false, true, false] },
    { value: 3, focus: '要求内容を整理して詳しく分析する', role: '要求分析', truth: [false, false, false, true] },
  ],
};
