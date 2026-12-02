import { code, p, table } from './definition';
import { drawing } from './legacy-2007-autumn-pm-06-09-figures';
import { bank, draftQuestion } from './legacy-2007-autumn-pm-06-09-support';
import { patterns, directions } from './legacy-2007-autumn-pm-6-model';

function listing(index:number) {
  const pattern=patterns[index], negated=index%2===1;
  const rows=pattern.map(row=>'        {'+[...row].map(c=>"'"+c+"'").join(', ')+'}').join(',\n');
  return `#include <stdio.h>
#define RSZ ${pattern[0].length}
#define CSZ ${pattern.length}

void invert(int, char[CSZ][RSZ]);

void invert(int invtype, char in[CSZ][RSZ]){
    int row = RSZ, col = CSZ;
    int i, j;

    if(${negated?'!(［a］)':'［a］'}){     /* 行数と列数の入替え */
        row = CSZ;
        col = RSZ;
    }
    for(i = 0; i < col; i++){
        for(j = 0; j < row; j++){
            switch(invtype){
                case 1:            /* 90度右回転 */
                    printf("%c", in[CSZ - j - 1][i]);
                    break;
                case 2:            /* 90度左回転 */
                    printf("%c", ［b］);
                    break;
                case 3:            /* 上下反転 */
                    printf("%c", in[CSZ - i - 1][j]);
                    break;
                case 4:            /* 左右反転 */
                    printf("%c", ［c］);
                    break;
                default:
                    break;
            }
        }
        printf("\\n");
    }
}

int main(void){
    char src[CSZ][RSZ] = {
${rows}
    };

    invert(1, src);
    invert(2, src);
    invert(3, src);
    invert(4, src);
    return 0;
}`;
}
export const q6=draftQuestion(6,'C：文字パターンの回転と反転','文字パターン・行列サイズと判定方向','オカエ',
  '原冊子のプロトタイプに内側の列幅を補い、mainを標準Cの宣言にした。四つの変換と解答欄を保ち、模様、行列の寸法、行列を入れ替える条件の評価方向を変える。',index=>{
    const rows=patterns[index].length, cols=patterns[index][0].length, last=cols-1;
    const input=(j:number)=>'dat[0]['+j+']', dest=(j:number)=>'out['+j+']['+(rows-1)+']';
    return {pages:[
      {page:22,blocks:[
        p('次の問6から問9までの4問については、この中から1問を選択する。二つ以上選択した答案は最初の1問を採点する。'),
        p('次のCプログラムの説明及びプログラムを読んで，設問に答えよ。'),
        p('教材編集版。原冊子p.24の関数invertの宣言と定義の行数CSZ・列数RSZをそろえ、mainをint main(void)にした。変換後の位置を説明するときは出力側をoutと記して入力と区別する。'),
        p('〔プログラムの説明〕配列inに格納された'+rows+'行×'+cols+'列の文字パターンを、引数invtypeの値（1～4）に従って回転又は反転して標準出力に出力する。'),
        table('表　引数invtypeの値と文字パターンの回転・反転種別',['invtypeの値','回転・反転種別'],directions.map((s,j)=>[String(j+1),s])),
        p('関数mainの実行結果をまとめた文字パターンの印字例を図に示す。'),
        drawing('6-pattern',index),
        p('回転及び反転操作の手順を、'+rows+'行'+cols+'列の配列datを例として説明する。90度回転では行と列の数が入れ替わる。'),
      ]},
      {page:23,blocks:[
        p('90度右回転では先頭行が右端の列に移る。次の行がその左の列に移り、最下行は左端の列に移る。'),
        table('先頭行から右端列への移動',['','第1文字','第2文字','…','後ろから2文字目','最後の文字'],[
          ['先頭行',input(0),input(1),'…',input(last-1),input(last)],['','↓','↓','','↓','↓'],
          ['右端列',dest(0),dest(1),'…',dest(last-1),dest(last)],
        ]),
        p('90度左回転では、先頭行の文字がout['+last+'][0]、out['+(last-1)+'][0]、…、out[0][0]に移る。次の行は左から2列目に移り、最下行は右端の列に移る。'),
        p('上下反転では先頭行の文字がout['+(rows-1)+'][0]、…、out['+(rows-1)+']['+last+']に移る。次の行は下から2行目に移り、最下行は先頭行に移る。'),
        p('左右反転では行内の順序を逆にする。先頭行はout[0]['+last+']、…、out[0][0]に移る。他の行も同じである。'),
      ]},
      {page:24,blocks:[p('〔プログラム〕'),code(listing(index),'c')]},
      {page:25,blocks:[p('設問　プログラム中の［　］に入れる正しい答えを、解答群の中から選べ。')],banks:[
        bank('a',['invtype == 1','invtype == 2','invtype == 3','invtype == 4','(invtype == 1) || (invtype == 2)','(invtype == 3) || (invtype == 4)'],index%2===1?'カ':'オ','c'),
        bank('bc',['in[RSZ - i - 1][j]','in[RSZ - j - 1][i]','in[i][CSZ - j - 1]',
          'in[i][RSZ - j - 1]','in[j][CSZ - i - 1]','in[j][RSZ - i - 1]'],'カエ','c'),
      ]},
    ],explanation:(index%2===1?'aの外に否定があるので上下・左右反転を表す条件を選ぶ。':'aは90度の右・左回転でのみ真になる。')
      +' bは出力の(i,j)へ、入力の行j・列RSZ−i−1を送る。cは入力の行iを保ち、列をRSZ−j−1にする。列幅と行数を混同すると長方形の模様を正しく復元できない。'};
  });
