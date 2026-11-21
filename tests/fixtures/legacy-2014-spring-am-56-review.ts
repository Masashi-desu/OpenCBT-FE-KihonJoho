/** IPA 2014 FE spring p.26 and key; JIS Q 20000-1:2012 §3.15 as documented by JIPDEC. */
export const spring2014KnownErrorReview = {
  source: '2014h26h-fe-am-56',
  officialAnswer: 'ア',
  cases: [
    { target: '既知の誤り（既知のエラー）', truth: [true, false, false, false] },
    { target: 'サービスデスクが新しく受け付けたインシデント', truth: [false, true, false, false] },
    { target: 'サービスマネジメント計画上の不備', truth: [false, false, true, false] },
    { target: 'プログラムの静的検査で見つかった誤り', truth: [false, false, false, true] },
  ],
  choices: [
    {
      role: 'known-error',
      evidence: [/原因まで判明した問題か、/, /原因を調査中でも/, /別の運用手順.*サービスへの支障を減らすか防げる/],
      rationale: /原因が分かった場合.*原因が未解明でも.*回避策.*どちらも該当する.*両方そろうまで待つ必要はない/,
    },
    {
      role: 'incident-intake',
      evidence: [/利用者.*サービスデスク.*連絡/, /初めて記録.*予定外のサービス停止/, /原因や対処.*まだ調査していない/],
      rationale: /サービス停止.*事象の受付.*原因や影響を抑える方法まで分かったとはいえない/,
    },
    {
      role: 'plan-defect',
      evidence: [/運営計画/, /一部署が担当するはずの当番.*二つの部署/, /別の運用作業.*担当が割り当てられていなかった/],
      rationale: /計画の中.*食い違い.*記載漏れ/,
    },
    {
      role: 'static-defect',
      evidence: [/動かさず/, /命令の記述を確認/, /型の異なるデータ.*代入/],
      rationale: /実行に先立ってソースを点検.*サービスの不具合との関係.*確認したことにはならない/,
    },
  ],
} as const;
