// Independent observations recorded from the original pages and the
// contemporary edition sources. This fixture imports no generator data.
export const deskReview = {
  questionPage: 26,
  officialKey: 'ア',
  choiceRoles: ['仮想', '兼任', '中央', 'ローカル'],
  criteria: [
    { term: '仮想', accepts: [{ all: [/東西の拠点/, /共通の受付システム/, /同じ窓口/] },
      { all: [/各地の事業所や自宅/, /共通の問合せフォーム/, /勤務場所を意識せず/] }] },
    { term: '兼任', accepts: [{ all: [/窓口専任の担当を置かず/, /通常業務と併せて問合せに対応/] }] },
    { term: '中央', accepts: [{ all: [/受付担当者を本社に集め/, /全拠点からの依頼/, /費用/, /引継ぎの負担を減らす/] }] },
    { term: 'ローカル', accepts: [{ all: [/各事業所の利用者の近く/, /その事業所の依頼/, /現地で相談/] }] },
  ],
  cases: [
    { value: 0, asks: 'バーチャル・サービスデスク', layout: '仮想', truth: [true, false, false, false] },
    { value: 1, asks: '中央サービスデスク', layout: '中央', truth: [false, false, true, false] },
    { value: 2, asks: 'ローカル・サービスデスク', layout: 'ローカル', truth: [false, false, false, true] },
    { value: 3, asks: 'バーチャル・サービスデスク', layout: '仮想', truth: [true, false, false, false] },
  ],
};

export const smsReview = {
  questionPage: 27,
  officialKey: 'イ',
  choiceRoles: ['点検（Check）', '計画（Plan）', '実行（Do）', '処置（Act）'],
  criteria: [
    { term: '点検（Check）', accepts: [{ all: [/経営陣/, /毎四半期/, /実績が方針や目標に沿っているか/, /議事録に残す/] }] },
    { term: '計画（Plan）', accepts: [{ all: [/担当者を個別に決める前/, /各職務/, /判断できる範囲と負う責任/, /役割表に定める/] }] },
    { term: '実行（Do）', accepts: [{ all: [/合意した管理手順を窓口に導入/, /運用費を割り当て/, /支出を管理/, /その手順でサービス管理/] }] },
    { term: '処置（Act）', accepts: [{ all: [/承認済みの再発防止策/, /実施日と担当を決め/, /作業手順に組み込み/, /結果を報告/] }] },
  ],
  cases: [
    { value: 0, asks: '計画（Plan）', truth: [false, true, false, false] },
    { value: 1, asks: '実行（Do）', truth: [false, false, true, false] },
    { value: 2, asks: '点検（Check）', truth: [true, false, false, false] },
    { value: 3, asks: '処置（Act）', truth: [false, false, false, true] },
  ],
};
