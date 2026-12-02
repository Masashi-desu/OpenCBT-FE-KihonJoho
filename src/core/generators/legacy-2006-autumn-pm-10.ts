import { code, p } from './definition';
import { bank, createLanguageDefinition, languageFigure, page } from './legacy-2006-autumn-pm-10-13-support';

const variants=[
  {target:'FE2006',examples:['FE2@06','F$U2006'],chars:'XYZ',kind:'数字'},
  {target:'Ab3417',examples:['Ab34@7','A$L3417'],chars:'QRS',kind:'英小文字'},
  {target:'Qa5178',examples:['Qa@178','$Ua5178'],chars:'ghj',kind:'英大文字'},
  {target:'Bz8394',examples:['Bz839@','B$L8394'],chars:'147',kind:'数字'},
];
export const q10Pattern=languageFigure(10,'pattern','図　対象文字とパターン文字列の対応関係',()=>({
  kind:'pattern',alt:'対象文字列の左から第1、第2、…の対象文字が並ぶ。条件文字列にはパターン文字列1、パターン文字列2、…が続く。それぞれの対象文字に対応するパターン文字列を使って順に条件判定する。',
}));
export const q10Examples=languageFigure(10,'examples','表　対象文字列と条件文字列の例',i=>{
  const {target,examples}=variants[i];
  return {kind:'table',columns:[],rows:[['対象文字列',target],['条件文字列',examples[0]],['',examples[1]]],
    hideHeadings:true,codeColumn:1,alt:'対象文字列：'+target+'。条件文字列：'+examples.join('、')+'。'};
});
const program=`#include <string.h>

int pattern_match_string(char *, char *);

static char numeral[] = "0123456789";                      /* 数字 */
static char lower[] = "abcdefghijklmnopqrstuvwxyz";        /* 英小文字 */
static char upper[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";        /* 英大文字 */

int pattern_match_string(char *target, char *cond){
    int flg = 0, i;

    while(*target != '\\0' && *cond != '\\0' && flg == 0){
        if(*cond == '$'){                    /* 先頭が'$'の場合 */
            cond++;
            if(*cond == 'N'){
                for(i = 0; numeral[i] != *target
                         && numeral[i] != '\\0'; i++);
                if(numeral[i] != *target) flg = 1;
            }else if(*cond == 'L'){
                for(i = 0; lower[i] != *target
                         && lower[i] != '\\0'; i++);
                if(lower[i] != *target) flg = 1;
            }else if(*cond == 'U'){
                for(i = 0; upper[i] != *target
                         && upper[i] != '\\0'; i++);
                if(upper[i] != *target) flg = 1;
            }else if(*cond != *target){
                flg = 1;
            }
        }else if(*cond == '['){              /* 先頭が'['の場合 */
            flg = 1;
            for(cond++; *cond != ']'; cond++)
                if(*target == *cond) flg = 0;
        }else if(*cond == '{'){              /* 先頭が'{'の場合 */
            for(cond++; *cond != '}'; cond++)
                if(*target == *cond) flg = 1;
        }else if(*cond != '@'){              /* 先頭が'@'でない場合 */
            if(*target != *cond) flg = 1;
        }
        if(flg == 0){
            target++;
            cond++;
        }
    }
    if(flg != 0){
        return strlen(target);
    }else if(*target == *cond){
        return 0;
    }else{
        return -1;
    }
}`;
const selection='次の問10から問13までの4問については，この中から1問を選択し，答案用紙の選択欄の「選」をマークして解答してください。なお，2問以上選択した場合には，はじめの1問について採点します。';
const bank1=['@','$A','$L','$LU','$N','$U','$@'];
const bank2=['0','−1','対象文字列の文字数','検査した対象文字数','検査して条件を満足していた対象文字数','検査していない対象文字数＋1','検査していない対象文字数＋2'];

export const q10=createLanguageDefinition(10,'C：パターン文字列の条件判定','対象文字列・文字種・集合の構成','abcdef',
  'アオアイアカ','原冊子のCコードを保ち、設問2のキと一致終了の条件を編集した。対象文字列例・集合要素・判定する文字種を同じ役割で変更する。',(i)=>{
    const {target,chars,kind}=variants[i];
    const symbols = [...chars].map(c => '“' + c + '”').join('，');
    const correctClass=kind==='数字'?'オ':kind==='英小文字'?'ウ':'カ';
    const a=bank(1,'ab',bank1,'ア'+correctClass,'c');
    const b=bank(1,'cd',['['+chars+']','{'+chars+'}','$'+chars+'$','$['+chars+'$]','${'+chars+'$}'],'アイ','c');
    return {pages:[
      page(34,[
        p(selection),
        p('次のCプログラムの説明及びプログラムを読んで，設問1，2に答えよ。'),
        p('教材編集版。原冊子p.37の解答群キ「検査していない対象文字数」は、全文字が一致すると0になる。この版ではキを「検査していない対象文字数＋2」に変更した。設問2(1)の一致は、両方の文字列が同時に終わる場合とする。'),
        p('〔プログラムの説明〕'),
        p('関数pattern_match_stringは，対象文字列を先頭から1文字ずつ順に調べ，パターン文字列が表現している条件を満足しているかどうかを判定するプログラムである。'),
        p('（1）条件文字列は，対象文字列の各文字（対象文字）に対する条件を表現した1文字以上の文字列（パターン文字列）を連結したものである。対象文字とパターン文字列の対応関係は，図のとおりである。'),
        q10Pattern.block(i),
        p('（2）関数pattern_match_stringの引数は，次のとおりである。\n    target：対象文字列\n    cond：条件文字列'),
        p('（3）対象文字は，英数字だけである。'),
        p('（4）パターン文字列に含まれる文字は，次のとおりである。\n    ① 英数字\n    ② “$”，“[”，“]”，“{”，“}”，“@”'),
        p('（5）対象文字列及び条件文字列に誤りはない。この教材では対象文字列の長さをintで表現できる範囲とする。'),
        p('（6）表の例では，対象文字列はいずれの条件文字列で表現される条件も満足している。'),
        q10Examples.block(i),
      ]),
      page(35,[p('〔プログラム〕'),code(program,'c')]),
      page(36,[
        p('設問1 パターン文字列に関する次の説明中の［　］に入れる正しい答えを，解答群の中から選べ。'),
        p('（1）対象文字が任意の英数字であることを表現するパターン文字列は，［a］である。'),
        p('（2）対象文字が'+kind+'であることを表現するパターン文字列は，［b］である。'),
        p('（3）対象文字が'+symbols+'のいずれかの文字であることを表現するパターン文字列は，［c］である。'),
        p('（4）対象文字が'+symbols+'のいずれの文字でもないことを表現するパターン文字列は，［d］である。'),
      ],[a,b]),
      page(37,[
        p('設問2 関数pattern_match_stringの返却値に関する次の説明中の［　］に入れる正しい答えを，解答群の中から選べ。'),
        p('（1）対象文字列のすべての文字が条件文字列で与えた条件を満足し，両方が同時に終わる場合，返却値として［e］を返す。'),
        p('（2）対象文字列の途中の文字に条件文字列で与えた条件を満足しないものがあった場合，そこで判定を終了し，返却値として［f］を返す。'),
        p('（3）対象文字列と条件文字列のいずれかが途中で終了してしまった場合（\'\\0\'が見つかった場合），そこで判定を終了し，返却値として−1を返す。'),
      ],[{...bank(2,'ef',bank2,'アカ'),label:'解答群'}]),
    ],explanation:'@では不一致の検査を行わないので任意の英数字に一致する。$Nは数字，$Lは英小文字，$Uは英大文字を調べる。['+chars+']はかっこ内のいずれか，{'+chars+'}はかっこ内のいずれでもない文字に一致する。'+
      '二つの文字列の終端に同時に達すれば0。途中で条件に一致しなければ，targetは不一致の文字を指したままなので，strlen(target)は検査していない文字数に不一致の1文字を加えた値となる。片方だけの終端へ達した場合は−1。対象文字列'+target+'は表の二つの条件を満たす。'};
  });
