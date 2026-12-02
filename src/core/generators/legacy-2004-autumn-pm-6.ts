import { code, p, table } from './definition';
import { bank, draftQuestion } from './legacy-2004-autumn-pm-06-09-support';

const examples = [
  { text: 'Hi!', converted: 'Hi%21', lowFirst: false },
  { text: 'A/B', converted: 'A%2FB', lowFirst: true },
  { text: 'x+y', converted: 'x%2By', lowFirst: false },
  { text: '7#Z', converted: '7%23Z', lowFirst: true },
] as const;
const pointerOptions=['&input','(&input)++','(*input)++','**input','**input++','*input','input','input++'];
const bitOptions=['*input << 4','*input >> 4','*input & 0x0F','*input & 0xF0','*input ^ 0x0F','*input ^ 0xF0','*input | 0x0F','*input | 0xF0'];

function listing(lowFirst: boolean) {
  const digits = lowFirst ? [
    '            output[1] = chars[ [b] ];', '            output[0] = chars[ [c] ];', '            output += 2;',
  ] : ['            *output++ = chars[ [b] ];','            *output++ = chars[ [c] ];'];
  return [
    'int replaceChar( unsigned char );','',
    'void URLEncode( unsigned char *input, unsigned char *output ) {',
    '    const unsigned char chars[] = "0123456789ABCDEF";','',
    "    while( *input != '\\0' ) {", '        if ( replaceChar( [a] ) ) {',
    "            *output++ = '%';", ...digits, '        } else {','            *output++ = *input;',
    '        }','        [d];','    }',"    *output = '\\0';",'}',
  ].join('\n');
}
function conversionTable(text:string, converted:string) {
  const bytes=(s:string)=>[...s].map(c=>c+' (0x'+c.charCodeAt(0).toString(16).toUpperCase().padStart(2,'0')+')');
  const target=bytes(converted);
  const mapping:string[]=[];
  for(const c of text) {
    const raw=c+' (0x'+c.charCodeAt(0).toString(16).toUpperCase()+')';
    if(/[A-Za-z0-9@*._-]/.test(c)) mapping.push(raw);
    else mapping.push(raw,'〃','〃');
  }
  return table('図　文字列パラメタの変換例（同じ入力から生じる出力は同じ列の上下で対応）',
    ['配列',...target.map((_,i)=>String(i)),String(target.length)],
    [['入力 '+text,...mapping,"'\\0' (0x00)"],['出力 '+converted,...target,"'\\0' (0x00)"]]);
}

export const q6 = draftQuestion(6,'Cで文字列パラメタを変換する','例の入力バイト列と16進2桁の書込み順','カイウク',
  '入力と出力の領域が終端を含めて重ならない前提を本文に補う。原冊子の無変換文字群と二つの共有解答群を維持し、出力の高位・低位桁に代入する順序と例を変える。',
  index => {
    const {text,converted,lowFirst}=examples[index];
    return {pages:[
      {page:23,blocks:[
        p('次のCプログラムの説明及びプログラムを読んで、設問に答えよ。'),
        p('CGIなどへ送るリクエストのURLに文字列パラメタを含めるときに用いる変換プログラムURLEncodeを作る。次に定める変換規則に従う。'),
        p('（1）入力はJIS X 0201の文字からなり、文字列の途中にナル文字（文字符号0x00）は含まない。'),
        p('（2）英数字（0x30～0x39、0x41～0x5A、0x61～0x7A）及び @（0x40）、*（0x2A）、-（0x2D）、.（0x2E）、_（0x5F）はそのまま出力する。それ以外は % に続いて文字符号を大文字の16進数2桁で表す。例として0x5Eは %5E になる。'),
        p('（3）void URLEncode(unsigned char *input, unsigned char *output) のinputは変換前の文字列、outputは変換後の文字列を格納する文字型配列へのポインタである。'),
        p('（4）outputの領域には変換後の文字列を格納できるだけの容量がある。教材で補った条件：終端のナル文字まで読書きできる、互いに重ならない二つの配列を渡す。問に明示した符号値を使う。'),
      ]},
      {page:24,blocks:[
        p('（5）「'+text+'」を変換すると「'+converted+'」となる。図の〃は左と同じ入力バイトを表す。'),
        conversionTable(text,converted),
        p('（6）用意された関数 int replaceChar(unsigned char c) は、引数が無変換文字なら0、それ以外なら1を返す。'),
        p('〔プログラム〕'),code(listing(lowFirst),'c'),
      ]},
      {page:25,blocks:[p('設問　プログラム中の空欄a～dに入れる正しい答えを、それぞれの解答群から選べ。')],
        banks:[bank('ad',pointerOptions,'カク','c'),bank('bc',bitOptions,lowFirst?'ウイ':'イウ','c')]},
    ],explanation:'aは現在の入力文字 *input、dは次の入力文字へポインタを移す input++ である。上位4ビットは *input >> 4、下位4ビットは *input & 0x0F で得る。'+
      (lowFirst?'ここでは低位桁の場所output[1]を先に埋めるのでbは下位、cは上位になる。':'出力を先頭から埋めるのでbは上位、cは下位になる。')+
      '対象例は '+converted+' で、最後にナル文字を1個書く。'};
  });
