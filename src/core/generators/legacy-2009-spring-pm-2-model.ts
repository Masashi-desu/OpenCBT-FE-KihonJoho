/** Independent review examples for the quality-model exercise. */
const conditions = [
  { topic: '作業実績', dimension: 'row', transform: 'cap', offset: 1, width: 32 },
  { topic: '棚別在庫', dimension: 'column', transform: 'floor', offset: 3, width: 16 },
  { topic: '会場別人数', dimension: 'row', transform: 'floor', offset: 2, width: 64 },
  { topic: '設備別稼働時間', dimension: 'column', transform: 'cap', offset: 4, width: 32 },
] as const;

type ReviewRow = {
  name: string;
  code: string;
  comment: string;
  revision?: string;
  quality: string;
};

export const spring2009Pm2TableProfile = 'legacy-2009-spring-pm-2-review-table';

export const qualityRows = [
  ['機能性', '受注した商品と数量を伝票どおりに出荷できたか。', '正確性'],
  ['使用性', '初めて担当する人は手順を習得して注文を入力できたか。', '習得性'],
  ['信頼性', '途中で空の入力を受け取った日にも、日次処理を最後まで実行できたか。', '成熟性'],
  ['効率性', 'データ量が増えたとき、処理の待ち時間と使用メモリはどう変わったか。', '時間効率性、資源効率性'],
  ['保守性', '請求額に誤りが出たとき、原因の箇所を見つけて修正できたか。', '解析性、変更性'],
  ['移植性', '出荷端末を別の機種に取り替えた後も、同じデータを処理できたか。', '環境適応性'],
] as const;

export const commonQualityChoices = [
  '移植性（環境適応性）',
  '効率性（資源効率性）',
  '信頼性（成熟性）',
  '保守性（解析性）',
  '保守性（変更性）',
] as const;
export const memoryChoices = [
  '不正な更新と同時に障害が判明するが、OSに記録機能がある場合は少ない',
  '不正な更新と同時に障害が判明するが、機器に記録機能がある場合は少ない',
  '書き換えられた内容を別の処理が後から読み、そこで障害が表面化すると、先に更新した箇所を突き止めにくい',
  '新たに取得できるメモリが残っている場合は、この種の障害は検出できない',
] as const;
export const declarationChoices = [
  '宣言できる変数と関数の数',
  '変数の型と関数の戻り値の型で、幅を記さない整数に割り当てられるビット数',
  'リンカが扱うことのできる関数のビット数',
  'ローダが取り込める関数の数',
] as const;

export function spring2009Pm2Review(values: number[]) {
  if (values.length !== 1 || !Number.isInteger(values[0]) || values[0] < 0 || values[0] >= conditions.length)
    throw Error('PARAMETER_CONSTRAINT');

  const { topic, dimension, transform, offset, width } = conditions[values[0]];
  const byRow = dimension === 'row';
  const outer = byRow ? 'row' : 'col';
  const inner = byRow ? 'col' : 'row';
  const outerEnd = byRow ? '行数' : '列数';
  const innerEnd = byRow ? '列数' : '行数';
  const axis = byRow ? '行' : '列';
  const relation = transform === 'cap' ? '>' : '<';
  const variable = 'Data[row, col]';
  const calculation = `基準値(${outer}) ＋ ${offset}`;
  const outerLoop = `■ ${outer}: 1, ${outer} ≤ ${outerEnd}, 1`;
  const innerLoop = `│ ■ ${inner}: 1, ${inner} ≤ ${innerEnd}, 1`;
  const sourceLoop = [outerLoop, innerLoop, `│ │ ▲ ${variable} ${relation} ${calculation}`,
    `│ │ │ ${variable} ← ${calculation}`, '│ │ ▼', '│ ■', '■'].join('\n');

  // Same four combinations of loop placement and write-back as the source.
  const loopChoices = [
    { once: false, direct: true },
    { once: true, direct: true },
    { once: false, direct: false },
    { once: true, direct: false },
  ].map(({ once, direct }) => {
    const target = direct ? variable : 'temp';
    const lines = [outerLoop];
    if (once) lines.push(`│ limit ← ${calculation}`);
    lines.push(innerLoop);
    if (!once) lines.push(`│ │ limit ← ${calculation}`);
    if (!direct) lines.push(`│ │ temp ← ${variable}`);
    lines.push(`│ │ ▲ ${target} ${relation} limit`, `│ │ │ ${target} ← limit`, '│ │ ▼', '│ ■', '■');
    return lines.join('\n');
  });

  const rows: ReviewRow[] = [
    {
      name: '平均の算出',
      code: '実数型: mean, samples, sum\nmean ← sum ÷ samples',
      comment: '対象件数が0のときも処理できるように、次の形に直す。',
      revision: '▲ samples > 0\n│ mean ← sum ÷ samples\n├─\n│ mean ← 0\n▼',
      quality: '［a］',
    },
    {
      name: '表の値の調整',
      code: sourceLoop,
      comment: `配列の行数、列数はいずれも1以上である。関数「基準値」は計算に時間がかかるが、その値は引数だけで決まり、他の状態は変えない。配列に書き戻す値を変えず、同じ${axis}で繰り返す計算を減らす。修正案は［b］。`,
      quality: '効率性（時間効率性）',
    },
    {
      name: '作業領域の管理',
      code: '領域を確保(address, size)\n…\n領域を返却(address)',
      comment: '確保範囲外や返却済みの領域への誤った書込みについて、通常の実行環境では書込みのたびの範囲・状態検査を行っていない。このため［c］。テスト時に追跡情報も記録する社内の同等関数に替える。',
      revision: 'テスト用確保(address, size, 記録情報)\n…\nテスト用返却(address, 記録情報)',
      quality: '保守性（試験性）',
    },
    {
      name: '機種ごとの型の扱い',
      code: '整数型: x, y, result\n整数型の関数: Join(x, y)\nresult ← Join(x, y)',
      comment: `同じ処理を複数機種で使用する。環境によって［d］が異なることがあるため、両方の機種で利用できる${width}ビットの整数を明示する。`,
      revision: `${width}ビット整数型: x, y, result\n${width}ビット整数型の関数: Join(x, y)`,
      quality: '［e］',
    },
  ];

  return { topic, rows, loopChoices, axis, width };
}

export function spring2009Pm2ReviewTableAlt(values: number[]) {
  return spring2009Pm2Review(values).rows.map(row =>
    [row.name, '修正前', row.code, 'レビュー指摘', row.comment,
      ...(row.revision === undefined ? [] : ['修正後', row.revision]), '品質特性', row.quality].join('\n')
  ).join('\n');
}
