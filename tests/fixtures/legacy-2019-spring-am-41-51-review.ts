// Independent observations of the paper and the contemporary standards.
export const riskReview = {
  officialKey: 'イ',
  choiceTerms: ['脆弱性', 'リスクレベル', 'リスクへの対応の優先順位', 'リスク基準'],
  clues: [
    [/予備電源がなく/, /停電すると.*停止/, /設備上の弱点/],
    [/停止する見込み/, /停止した場合に業務へ及ぶ影響/, /双方を考慮/, /段階で表した大きさ/],
    [/対策が必要な事象/, /業務の締切/, /着手できる時期/, /対応するかを決めた順番/],
    [/業務上許せる停止時間/, /分析結果と照合/, /対応の必要性を判断/, /あらかじめ定めた目安/],
  ],
  cases: [
    { value: 0, term: 'リスクレベル', truth: [false, true, false, false] },
    { value: 1, term: '脆弱性', truth: [true, false, false, false] },
    { value: 2, term: 'リスクへの対応の優先順位', truth: [false, false, true, false] },
    { value: 3, term: 'リスク基準', truth: [false, false, false, true] },
  ],
};

export const projectReview = {
  officialKey: 'イ',
  choiceTerms: ['コミュニケーション', 'スコープ', '調達', 'リスク'],
  firstPurposeCriteria: [
    [/関係者ごとに必要な進捗や決定事項/, /知らせる頻度と手段/],
    [/待ち時間を短くするため/, /作る予約画面/, /予約を受け付ける条件/, /変更する受付業務と変更しない業務/],
    [/機器を入手する前/, /外部へ依頼する内容/, /見積依頼から契約に至る手順/],
    [/起きるか分からない事象を洗い出し/, /目標への影響を記録/],
  ],
  secondPurposeCriteria: [
    [/関係者に必要な情報を予定に沿って届け/, /照会にも必要な情報を提供/],
    [/成果物の予約画面/, /予約内容を変更できる機能を加える/, /電話受付の負担を減らす効果/, /公開の遅れや利用者の混乱を抑え/, /追加する機能の範囲を調整/],
    [/候補企業から提案を受け/, /価格や納入条件を比較/, /契約先を決める/],
    [/洗い出した事象/, /起きたときの不利益を抑える/, /好機を生かす準備/],
  ],
  cases: [
    { value: 0, expected: 'スコープ', truth: [false, true, false, false] },
    { value: 1, expected: 'コミュニケーション', truth: [true, false, false, false] },
    { value: 2, expected: '調達', truth: [false, false, true, false] },
    { value: 3, expected: 'リスク', truth: [false, false, false, true] },
  ],
};
