// Independent observations of the official questions and the contemporary
// development and problem-management processes. No generator data is imported.
export const designReview = {
  officialKey: 'イ',
  roles: ['仕様合意', '方式設計', '詳細設計', '要求分析'],
  clues: [
    [/図書館の職員から意見を聞いて/, /機能や条件を確定/],
    [/合意済みの要件を基に/, /予約受付、貸出状況の照会、通知を担う部分/, /ソフトウェア全体の大まかな構成/, /各部分の役割/],
    [/入力検査、条件分岐、記録更新の手順/, /コードの各命令に落とし込める粒度/],
    [/要求を図や一覧に表し/, /実現方法を決める前に/, /必要な情報や条件を順に掘り下げ/],
  ],
  cases: [
    { value: 0, focus: 'ソフトウェア方式設計を行う', role: '方式設計', truth: [false, true, false, false] },
    { value: 1, focus: '顧客と仕様を決定する', role: '仕様合意', truth: [true, false, false, false] },
    { value: 2, focus: '実装直前の処理を詳細に設計する', role: '詳細設計', truth: [false, false, true, false] },
    { value: 3, focus: '要求内容を図表に整理して分析する', role: '要求分析', truth: [false, false, false, true] },
  ],
};

export const incidentReview = {
  officialKey: 'ウ',
  truth: [false, false, true, false],
  falseDescriptions: [
    { index: 0, clues: [/問題とインシデント/, /必ず別の分類基準/] },
    { index: 1, clues: [/一つの問題の記録に関連付けられる/, /インシデントの記録は、常に一件だけ/] },
    { index: 3, clues: [/既知の誤りが分かった/, /問題の記録を終了/, /起点となったインシデントの記録を消去/] },
  ],
  cases: [
    {
      value: 0,
      premise: /受け付けた障害を手掛かり.*問題を登録/,
      trace: /きっかけとなったインシデントの記録をたどれるように関連付ける/,
    },
    {
      value: 1,
      premise: /二つの事業所.*両方の停止の記録.*一つの問題を登録/,
      trace: /二つの停止の記録を、一つの問題の記録に関連付ける/,
    },
    {
      value: 2,
      premise: /三件の障害報告のうち二件.*残る一件は別の原因/,
      trace: /きっかけとなった二件の記録をひも付け.*別の原因だった報告を調査の起点には含めない/,
    },
    {
      value: 3,
      premise: /既知の誤りとして記録.*恒久対策を確認して問題の記録を終了/,
      trace: /終了した後も.*起点となった障害の記録と、その記録への参照を履歴として残す/,
    },
  ],
};
