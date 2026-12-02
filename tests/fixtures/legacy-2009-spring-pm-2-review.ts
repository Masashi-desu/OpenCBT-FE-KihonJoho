/** Reviewed from IPA p.9–11, key and commentary, and the historical JIS mapping.
 * These facts do not import the generator's scenarios, content, or answers.
 */
export const spring2009Pm2IndependentReview = {
  keys: ['ウ', 'イ', 'ウ', 'イ', 'ア'],
  fields: ['a', 'b', 'c', 'd', 'e'],
  bankSizes: [5, 4, 4, 4, 5],
  taxonomy: [
    ['機能性', ['正確性']],
    ['使用性', ['習得性']],
    ['信頼性', ['成熟性']],
    ['効率性', ['資源効率性', '時間効率性']],
    ['保守性', ['解析性', '変更性']],
    ['移植性', ['環境適応性']],
  ],
  qualityRoles: ['移植性（環境適応性）', '効率性（資源効率性）', '信頼性（成熟性）', '保守性（解析性）', '保守性（変更性）'],
  memoryRoles: [
    [/同時に.*判明/, /OS.*記録/],
    [/同時に.*判明/, /機器.*記録/],
    [/後から.*障害/, /先に更新した箇所.*突き止めにくい/],
    [/取得できるメモリ.*残って/, /検出できない/],
  ],
  widthRoles: [
    [/変数と関数の数/],
    [/変数の型.*関数の戻り値/, /幅を記さない.*ビット数/],
    [/リンカ.*関数のビット数/],
    [/ローダ.*関数の数/],
  ],
  variants: [
    { grouping: 'row', newThreshold: 1, relation: '>', width: 32 },
    { grouping: 'col', newThreshold: 3, relation: '<', width: 16 },
    { grouping: 'row', newThreshold: 2, relation: '<', width: 64 },
    { grouping: 'col', newThreshold: 4, relation: '>', width: 32 },
  ],
} as const;
