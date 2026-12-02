import { code, p, table } from './definition';
import { answers, bankBlocks, define, single } from './legacy-2006-spring-pm-01-05-shared';
import { draw } from './legacy-2006-spring-pm-01-05-figures';
import { clusterExample } from './legacy-2006-spring-pm-4-model';
const pseudocodeChoices = (options: readonly string[]) => options.map(text => [code(text)]);
const notation = [
  p('公式冊子PDF p.3–4の擬似言語をこの問題で用いる範囲で説明する。'),
  table('記法', ['記号','意味'], [
    ['○','手続や変数の名前と型を宣言する。'], ['/* … */','注記を記す。'],
    ['・変数 ← 式','式の値を変数に代入する。'], ['▲ 条件 ～ ▼','条件が真なら上段，偽なら区切り線の下段を実行する。'],
    ['■ 条件 ～ ■','先に条件を調べ，真の間だけ内側の処理を繰り返す。'],
    ['÷','整数同士の除算では整数の商をとる。'], ['≠，≦，＞','等しくない，以下，大きい，を判定する。'],
    ['and，or','論理積，論理和。関係演算を先に計算し，andはorより優先する。'],
  ]),
];
const aChoices = [
  'FileSize ÷ CSIZE', 'FileSize ÷ CSIZE ＋ 1', 'FileSize ÷ CSIZE − 1',
  '（FileSize ＋ CSIZE ＋ 1）÷ CSIZE', '（FileSize ＋ CSIZE − 1）÷ CSIZE',
];
const bcdChoices = (end: number) => [
  'FAT[Idx] ← Idx', 'FAT[Idx] ← Wk', 'FAT[Idx] ← ' + signed(end), 'FAT[Wk] ← Idx', 'FAT[Wk] ← Wk',
  'FAT[Wk] ← ' + signed(end), 'Idx ← FAT[Idx]', 'Idx ← FAT[Wk]', 'Idx ← Wk',
];
const efChoices = [
  'Idx ≦ CMAX', 'Idx ＞ CMAX', 'Idx ≦ CMAX and FCT[Idx].Name ≠ FileName',
  'Idx ≦ CMAX or FCT[Idx].Name ≠ FileName', 'Idx ＞ CMAX and FCT[Idx].Name ≠ FileName',
  'Idx ＞ CMAX or FCT[Idx].Name ≠ FileName',
];
const signed = (value: number) => String(value).replace('-', '−');

const struct = [
  '構造体型：FCT[1000] {',
  '  文字型：Name,          /* ファイル名 */',
  '  日時型：Cdate,         /* 作成日時 */',
  '  整数型：Size,          /* ファイルの大きさ */',
  '  整数型：ClstS          /* 先頭クラスタの番号 */',
  '}',
];

const createStart = (size: number) => [
  '○大域：整数型：CSIZE ＝ ' + String(size).padEnd(8) + '/* クラスタの大きさ */',
  '○大域：整数型：AMAX ＝ 2000        /* FATの要素数 */',
  '○大域：整数型：CMAX ＝ 1000        /* FCTの要素数 */',
  '○大域：整数型：FAT[AMAX]',
  '○大域：構造体型：FCT[CMAX] {',
  '        文字型：Name,              /* ファイル名 */',
  '        日時型：Cdate,             /* 作成日時 */',
  '        整数型：Size,              /* ファイルの大きさ */',
  '        整数型：ClstS              /* 先頭クラスタの番号 */',
  '      }',
  '',
  '○整数型：CreateFile(文字型：FileName, 整数型：FileSize)',
  '○整数型：ClstNum, ClstS, Idx, Wk',
  '○論理型：ErrFlg',
  '・ErrFlg ← false',
  '・ClstNum ← ［a］',
  '・Idx ← 1',
  '■ Idx ≦ AMAX and FAT[Idx] ≠ 0',
  '│   ・Idx ← Idx ＋ 1',
  '■',
  '▲ Idx ≦ AMAX',
  '│   ・ClstS ← Idx',
  '│   ・ClstNum ← ClstNum − 1             /* クラスタの確保 */',
  '│   ■ ClstNum ＞ 0 and ErrFlg ＝ false',
  '│   │   ・Wk ← Idx',
  '│   │   ・Idx ← Idx ＋ 1',
  '│   │   ■ Idx ≦ AMAX and FAT[Idx] ≠ 0',
  '│   │   │   ・Idx ← Idx ＋ 1',
  '│   │   ■',
  '│   │   ▲ Idx ≦ AMAX',
  '│   │   │   ・［b］',
  '│   │   │   ・ClstNum ← ClstNum − 1',
  '│   │   ├─────',
  '│   │   │   ・ErrFlg ← true',
  '│   │   ▼',
  '│   ■',
  '│   ▲ ErrFlg ＝ false',
  '│   │   ・［c］',
  '│   │   ・Idx ← 1                        /* FCTの未使用要素に記録 */',
  '│   │   ■ Idx ≦ CMAX and FCT[Idx].Name ≠ 空文字列',
  '│   │   │   ・Idx ← Idx ＋ 1',
  '│   │   ■',
];

const createEnd = (corrected: boolean) => [
  '│   │   ▲ Idx ≦ CMAX',
  '│   │   │   ・FCT[Idx].Name ← FileName',
  '│   │   │   ・FCT[Idx].Cdate ← DateTime()',
  '│   │   │                           /* 現在の日時を返すシステム関数 */',
  '│   │   │   ・FCT[Idx].Size ← FileSize',
  '│   │   │   ・FCT[Idx].ClstS ← ClstS',
  '│   │   ├─────',
  '│   │   │   ・ErrFlg ← true',
  '│   │   ▼',
  '│   ▼',
  '│   ▲ ErrFlg ＝ true',
  '│   │   ' + (corrected ? '・' : '  ') + 'Idx ← ClstS           /* エラーのときに、確保したクラスタの解放 */',
  '│   │   ■ FAT[Idx] ＞ 0',
  '│   │   │   ・Wk ← FAT[Idx]',
  '│   │   │   ・FAT[Idx] ← 0',
  '│   │   │   ・［d］',
  '│   │   ■',
  '│   │   ・FAT[Idx] ← 0',
  '│   ▼',
  '├─────',
  '│   ・ErrFlg ← true',
  '▼',
  '▲ ErrFlg ＝ false',
  '│   ・return ClstS',
  '├─────',
  '│   ・return −1',
  '▼',
];

const deleteProgram = (end: number) => [
  '○整数型：DeleteFile(文字型：FileName)',
  '○整数型：Idx, Wk',
  '・Idx ← 1',
  '■ ［e］',
  '│   ・Idx ← Idx ＋ 1',
  '■',
  '▲ ［f］',
  '│   ・FCT[Idx].Name ← 空文字列',
  '│   ・Idx ← FCT[Idx].ClstS           /* クラスタの解放 */',
  '│   ■ FAT[Idx] ≠ ' + signed(end),
  '│   │   ・Wk ← FAT[Idx]',
  '│   │   ・FAT[Idx] ← 0',
  '│   │   ・［d］',
  '│   ■',
  '│   ・FAT[Idx] ← 0',
  '│   ・return 0',
  '├─────',
  '│   ・return −1',
  '▼',
].join('\n');

export function spring2006Pm4Pages(index: number, print = true) {
  const { size, end } = clusterExample(index);
  const start = createStart(size);
  const ending = createEnd(true);
  return [
    [p('次のプログラムの説明及びプログラムを読んで，設問1，2に答えよ。'),
      p('教材での編集　この問題のandは左から評価し，左辺が偽のとき右辺を評価しない。公式の共通記法にある演算の優先順位に，この教材の評価規則を補った。'),
      p('公式正誤表（PDF p.2）に従い，印刷p.17の上から12行目の代入「Idx ← ClstS」の前に動作記号を表示する。'),
      p('〔プログラム1の説明〕'), p('関数 CreateFile は，ディスクにファイルの領域を確保するプログラムである。'),
      p('（1）ディスク上のファイルは，ファイル管理テーブル（以下，FCTという）とファイル割当テーブル（以下，FATという）で管理される。なお，ファイル名は一意である。'),
      p('（2）ディスクは，クラスタと呼ばれる一定の大きさの領域に区切られる。クラスタには，1から始まる番号が順に付けられている。ファイルは，1個以上のクラスタを使用する。複数のクラスタを使用するファイルは，クラスタを連結リストとして使うので，必ずしも連続するクラスタを使用するとは限らない。なお，クラスタの大きさは'+size.toLocaleString('en-US')+'バイトである。'),
      p('（3）FCTは構造体の配列であり，構造体のメンバとその意味は次のとおりである。'),
      code(struct.join('\n')), p('例えば，第10要素のメンバ Name の参照は，FCT[10].Name と表記する。'),
      p('（4）FATは，クラスタの使用状況を示す整数型の配列であり，クラスタの状態に応じて，次に示す値が格納されている。'),
      table('FATの格納値', ['i番目のクラスタの状態', '区分', 'FAT[i] の値'], [
        ['未使用', '', '0'], ['使用中', 'ファイルの末尾以外', '次のクラスタの番号'], ['使用中', 'ファイルの末尾', signed(end)],
      ]),
      p('（5）FCTとFATは，ともに大域変数であり，配列の要素番号は1から始まる。')],
    [p('（6）FCTとFATの使用例を，次に示す。ここで，Nameの内容が空文字列の場合は，その配列要素が未使用であることを示す。'),
      draw('cluster-example', index, 'FCTとFATの使用例'),
      p('（7）関数 CreateFile がファイルの領域を確保する手順は，次のとおりである。'),
      p('① FAT内を先頭から順番に調べて，引数で指定されたファイルが格納できる必要最小限の個数のクラスタを確保する。'),
      p('② FCT内を先頭から順番に調べて，未使用要素（メンバ Name の内容が空文字列）に情報を記録する。'),
      p('③ FAT内で必要なクラスタが確保できない場合や，FCT内に未使用要素がない場合はエラーとする。'),
      p('（8）関数 CreateFile の引数と返却値の仕様を次に示す。'),
      table('CreateFile の引数と返却値', ['引数名／返却値', 'データ型', '入力／出力', '意味'], [
        ['FileName','文字型','入力','作成するファイル名'],
        ['FileSize','整数型','入力','作成するファイルの大きさ（バイト数）\nFileSize ＞ 0'],
        ['返却値','整数型','出力','1以上のとき先頭クラスタの番号\n−1のときエラー'],
      ])],
    [p('〔プログラム1〕'), code((print ? start : [...start, ...ending]).join('\n'))],
    [...(print ? [code(ending.join('\n'))] : []),
      p('設問1　プログラム1中の空欄に入れる正しい答えを，解答群の中から選べ。'),
      ...(print ? bankBlocks('aに関する解答群', pseudocodeChoices(aChoices)) : [])],
    [...(print ? bankBlocks('b〜dに関する解答群', pseudocodeChoices(bcdChoices(end))) : []),
      p('設問2　関数 DeleteFile は，ファイルを削除するプログラムである。次のプログラム2中の空欄に入れる正しい答えを，解答群の中から選べ。ただし，［d］には設問1の正しい答えが入っているものとする。'),
      p('関数 DeleteFile の引数と返却値の仕様を次に示す。'),
      table('DeleteFile の引数と返却値', ['引数名／返却値', 'データ型', '入力／出力', '意味'], [
        ['FileName','文字型','入力','削除するファイル名'], ['返却値','整数型','出力','0のとき正常終了\n−1のときエラー'],
      ]),
      p('〔プログラム2〕'), code(deleteProgram(end))],
    print ? bankBlocks('解答群', pseudocodeChoices(efChoices)) : [],
  ];
}

export const spring2006Pm4 = define(
  4, 'クラスタの確保・解放とファイル管理', 'a=オ／b=エ／c=ウ／d=ケ／e=ウ／f=ア',
  'クラスタの大きさ・終端値・割当表の使用例',
  'クラスタの大きさと連結リストの終端値、各ファイルの大きさとクラスタの位置を変える。公式正誤表に従いロールバックを始める代入の動作記号を反映。',
  '原資料の配列1始まり、FileSize＞0、整数同士の除算、ファイル名一意、未使用0、終了時の復元を照合。印刷p17／PDF p18の上から12行目の Idx ← ClstS の前に、PDF p2正誤表どおり動作記号を追記。クラスタにちょうど収まる・1バイト超える・不足する場合を独立に検算。式の記号の役割と択の順を維持するので解答記号は固定。',
  index => {
    const { size, end } = clusterExample(index);
    return {
      prompt: spring2006Pm4Pages(index, false).flat(),
      contexts: [{ title:'共通擬似言語の記述形式（問4で使う項目）', presentation:'text_figure', blocks:notation }],
      ...answers([pseudocodeChoices(aChoices), pseudocodeChoices(bcdChoices(end)), pseudocodeChoices(efChoices)], [
        single('a', 'a', 0, 4), single('b', 'b', 1, 3), single('c', 'c', 1, 2),
        single('d', 'd', 1, 8), single('e', 'e', 2, 2), single('f', 'f', 2, 0),
      ]),
      explanation: 'FCTは本文で定義したファイル管理テーブル。FAT（File Allocation Table、ファイル割当テーブル）はクラスタの連結と使用状況を記録する。クラスタは'+size+
        'バイトなので必要個数は FileSize を CSIZE で割り切り上げた値。正の整数では（FileSize＋CSIZE−1）÷CSIZEで求められる。Wkに直前クラスタ，Idxに次の空きを取るので FAT[Wk] ← Idx とつなぎ，最後には'+
        signed(end)+'を入れる。解放では次の番号をWkに退避し，元のセルを0にしてから Idx ← Wk と進める。削除は Idx ≦ CMAX の範囲で名前が違う間だけ進む。探索後に Idx ≦ CMAX なら見つかったファイルを削除できる。',
    };
  }, { answerVariation: 'fixed' },
);
