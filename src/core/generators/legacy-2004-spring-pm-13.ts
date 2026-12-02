import { code, p, table } from './definition';
import { answers, asCode, define, single } from './legacy-2004-spring-pm-01-05-shared';
import { spring2004PmPageAssetId, spring2004PmReference } from './legacy-2004-spring-pm-materials';

const references=[60,61,62,63,64,65];
const examples=[
  {digits:'1234567890',at:'6',short:'1234',long:'1234567890123456'},
  {digits:'9081726354',at:'5',short:'84021',long:'9876543210987654'},
  {digits:'6180472953',at:'9',short:'700901',long:'17820934560017928'},
  {digits:'7391046825',at:'0',short:'3005',long:'1002703094056007'},
];
const branches=['JMI','JNZ','JZE'].flatMap(op=>['MOVCHR','OUTPUT','RANK'].map(label=>op+' '+label));
const memory=['LAD GR0,0,GR1','LD GR0,COMMA','LD GR0,SPACE','ST GR0,OUTB,GR1','ST GR0,OUTB,GR2',
  'ST GR1,OUTLNG','ST GR2,OUTLNG'];
const hex=(value:number)=>'#'+value.toString(16).toUpperCase().padStart(4,'0');
const gr0=Array.from({length:10},(_,i)=>hex(0x30+i));
const gr2=Array.from({length:10},(_,i)=>hex(9+i));
const gr3=[0,1,2,3,65535].map(hex);

const source=[
'EDOUT   START',
'        RPUSH',
'        LD      GR0,0,GR1       ; 先頭の数字のアドレスをGR0へ',
'        ST      GR0,ADDRS',
'        LD      GR1,1,GR1       ; 文字列の長さをGR1へ',
'        ADDL    GR1,ADDRS',
'        LAD     GR1,-1,GR1      ; 最後の数字のアドレス',
'        LD      GR2,OUTLNG      ; 出力領域の添字',
'        LAD     GR3,3           ; 位取りカウンタ初期化',
'LOOP    SUBA    GR2,=1         ; 出力領域の最後か？',
'        ［a］',
'        CPL     GR1,ADDRS       ; 先頭の数字か？',
'        JMI     SPACIN',
'        SUBA    GR3,=1         ; 位取りの判断',
'        ［b］',
'        LD      GR0,0,GR1',
'        LAD     GR1,-1,GR1',
'        JUMP    MOVCHR',
'RANK    ［c］',
'        LAD     GR3,3           ; 位取りカウンタ再初期化',
'        JUMP    MOVCHR',
'SPACIN  LD      GR0,SPACE',
'MOVCHR  ［d］',
'        JUMP    LOOP',
'OUTPUT  OUT     OUTB,OUTLNG',
'        RPOP',
'        RET',
'OUTB    DS      18',
'ADDRS   DS      1',
"COMMA   DC      ','",
"SPACE   DC      ' '",
'OUTLNG  DC      18',
'        END',
];
const listing=source.map((line,index)=>String(index+1).padStart(2)+'  '+line).join('\n');
function edit(input:string){
  let chars='';
  for(let i=0;i<input.length;i++){
    if(i>0&&(input.length-i)%3===0)chars+=',';
    chars+=input[i];
  }
  return chars.slice(-18).padStart(18,' ');
}
export const spring2004Pm13=define(13,'CASL IIで数値文字列を18語に編集する','イウイオクエイ',
  '入力数字列、命令実行前に参照する数字、短い例と切捨て例',
  '入力と作業領域の番地範囲、先頭番地0の除外、正の長さと必要な文字コードを解答前に明示し、入力列と着目点を変える。',
  'GR1でパラメタを渡し、三桁ごとに区切り、右揃え18語にする。元の33行と2設問7欄、退避と復元、CASL II付録の権利確認済み範囲を保持する。',
  index=>{
    const {digits,at,short,long}=examples[index],sourceIndex=digits.indexOf(at),right=digits.length-1-sourceIndex;
    const current0=digits.charCodeAt(sourceIndex+1),current2=17-right-Math.floor(right/3),current3=2-right%3;
    return {prompt:[
      p('問13　次のアセンブラプログラムの説明及びプログラムを読んで，設問1，2に答えよ。'),
      p('副プログラムEDOUTは10進数の文字列を編集して出力する。主プログラムはGR1にパラメタの先頭番地を格納して呼び出す。'),
      table('パラメタ',['アドレス','内容'],[['(GR1)＋0','文字列の先頭アドレス'],['(GR1)＋1','文字列の長さ']]),
      p('文字列は数字0～9だけで、連続する各語に1文字ずつ、下位8ビットに格納する。上位8ビットはすべて0とする。'),
      p('教材での編集　入力は1文字以上で、先頭番地は1以上。入力の最終語、2語のパラメタ、連続18語の出力、作業領域、プログラムとスタックを16ビット番地内に互いに重ならないよう確保する。'),
      p('本問で使用する文字の値は、数字0～9が順に#0030～#0039、コンマが#002C、間隔文字が#0020である。'),
      p('EDOUTは文字列の右端から3文字ごとにコンマを挿入する。結果の各文字をOUTBの各語の下位8ビットに、右詰めで格納する（上位8ビットは0）。18文字未満なら残りを間隔文字で埋め、19文字以上なら右から18文字だけを格納する。副プログラムから戻るときはGR1～GR7を元に戻す。'),
      table('編集前と出力の例（△は間隔文字）',['編集前の文字列','出力する文字列'],[[short,edit(short).replaceAll(' ','△')],[long,edit(long).replaceAll(' ','△')]]),
      p('〔プログラム〕'),code(listing,'casl2'),
      p('設問1　プログラム中のa～dに入れる正しい答えを選べ。'),
      p('設問2　入力文字列を「'+digits+'」とする。行番号16の命令を実行する直前のGR1が指すメモリの内容が「'+at+'」のとき、GR0は［e］、GR2は［f］、GR3は［g］である。'),
    ],contexts:[spring2004PmReference('アセンブラ言語の仕様',references)],
    ...answers([asCode(branches,'casl2'),asCode(memory,'casl2'),asCode(gr0,'casl2'),asCode(gr2,'casl2'),asCode(gr3,'casl2')],
      [single('a','設問1 a',0,1),single('b','設問1 b',0,2),single('c','設問1 c',1,1),single('d','設問1 d',1,4),
       single('e','設問2 e',2,gr0.indexOf(hex(current0))),single('f','設問2 f',3,gr2.indexOf(hex(current2))),single('g','設問2 g',4,gr3.indexOf(hex(current3)))]),
    explanation:'OUTBの添字を17から減らし、負になったら出力する。数字を3個出すたびに次の減算で位取りカウンタが負となり、RANKでコンマを読み込む。MOVCHRでは文字をGR2番目の出力語へ格納する。'+
       '「'+at+'」より右の数字は'+right+'個で、途中のコンマは'+Math.floor(right/3)+'個。行16の直前ではGR0に前回出した数字「'+digits[sourceIndex+1]+'」の'+hex(current0)+
       '、GR2には出力位置'+hex(current2)+'、GR3には減算後の'+hex(current3)+'が入る。先頭番地が0だと最初の文字を読んだあとに#FFFFへ折り返すため、教材では先頭番地1以上を明示した。'};
  },{fixedReferenceAssetIds:references.map(spring2004PmPageAssetId)});
