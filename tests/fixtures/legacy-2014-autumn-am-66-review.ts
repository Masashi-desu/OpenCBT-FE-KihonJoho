/** IPA paper p.28, official answer sheet, and IPA 2013 procurement guide pp.24–25.
 * Recognition rules for the displayed example are independent of generator output
 * and do not depend on its target indices or answer field.
 */
export const autumn2014FrameActivityReview = {
  officialNumber: 66,
  officialAnswer: 'エ',
  roles: [
    {
      id: 'stakeholder',
      activity: '利害関係者の識別',
      work: [/計画.*運用.*廃止/, /誰に.*参加/, /洗い出す/],
      reason: /各時期.*人や組織/,
    },
    {
      id: 'evaluate',
      activity: '要件の評価',
      work: [/集めた要件/, /異なる取消期限.*起点が不明/, /矛盾しない.*整理/],
      reason: /収集済み.*曖昧さや不整合/,
    },
    {
      id: 'agree',
      activity: '要件の合意',
      work: [/両立しない.*実現できない/, /対応案.*説明/, /了承を得る/],
      reason: /対応.*説明.*了承/,
    },
    {
      id: 'identify',
      activity: '要件の識別',
      work: [/聞き取り/, /必要な機能.*利用条件/, /申込み.*受付までの流れ/, /聞き漏らし/],
      reason: /聞き出し.*制約.*利用時の流れ/,
    },
  ],
  cases: [
    { values: [0], target: 'identify', expectedTruth: [false, false, false, true] },
    { values: [1], target: 'stakeholder', expectedTruth: [true, false, false, false] },
    { values: [2], target: 'evaluate', expectedTruth: [false, true, false, false] },
    { values: [3], target: 'agree', expectedTruth: [false, false, true, false] },
  ],
} as const;
