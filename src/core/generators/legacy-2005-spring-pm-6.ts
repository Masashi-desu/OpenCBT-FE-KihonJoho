import { code, p, table } from './definition';
import { bank, draftQuestion } from './legacy-2005-spring-pm-06-09-support';
import { draw, wordExamples } from './legacy-2005-spring-pm-06-09-figures';

const loop = ['idx <= line_w','idx < line_w','idx + 1 < line_w','str_list[idx] != NULL','str_list[idx] = NULL','str_list[idx] == NULL'];
const width = ['cur_w += space_w','cur_w += str_w','cur_w = 0','cur_w = space_w','cur_w = space_w + str_w','cur_w = str_w'];
const lookup = ['*str != *char_list[idx].char_p','*str != char_list[idx].char_p','*str == *char_list[idx].char_p',
  '*str == char_list[idx].char_p','str != char_list[idx].char_p','str == char_list[idx].char_p'];
const declaration='typedef struct { char char_p; /* 文字 */\n                 int  char_w; /* 文字幅（ポイント数） */\n               } CHARPROF;';
function program(negated:boolean) {
  return ['#include <stdio.h>','',declaration,'',
    'void print_string(int, char *[], CHARPROF *, int);','int word_width(char *, CHARPROF *);','',
    'void print_string(int line_w, char *str_list[],','                  CHARPROF *char_list, int space_w) {',
    '    int cur_w = 0, str_w, idx;','', '    for (idx = 0; ［a］; idx++) {',
    '        str_w = word_width(str_list[idx], char_list);','        ［b］;',
    '        if (cur_w == str_w)     /* 最初の単語？ */','            printf("%s", str_list[idx]);',
    '        else {','            cur_w += space_w;','            if (cur_w <= line_w)',
    '                printf(" %s", str_list[idx]);','            else {','                ［c］;',
    '                printf("\\n%s", str_list[idx]);','            }','        }','    }',
    "    putchar('\\n');",'}','','int word_width(char *str, CHARPROF *char_list) {','    int print_w = 0, idx;','',
    "    while (*str != '\\0') {",'        for (idx = 0; '+(negated?'!(［d］)':'［d］')+'; idx++);',
    '        print_w += char_list[idx].char_w;','        str++;','    }','    return print_w;','}'].join('\n');
}
export const q6 = draftQuestion(6,'文字幅に合わせる英文の改行','単語列と文字幅照合ループの判定',
  'a=エ／b=イ／c=カ／d=イ',
  '空でない単語、正の文字幅とintの加算上限を教材で明示する。4欄・Cプログラムを保持し、単語図と、探索を続ける条件・一致で終了する条件を切り替える。',
  index=>{
    const negated=index%2===1, words=wordExamples[index];
    return {pages:[
      {page:24,blocks:[
        p('問6　次のCプログラムの説明及びプログラムを読んで，設問に答えよ。'),
        p('関数print_stringは，文字ごとの字幅に従う欧文ピッチ処理で，単語の途中で改行しないよう英文を出力する。'),
        table('print_stringの引数',['引数','意味'],[
          ['line_w','1行の行幅（ポイント数）'],['str_list','出力順の単語配列。末尾はNULL'],
          ['char_list','文字と文字幅（ポイント数）の組からなるCHARPROFの配列'],['space_w','空白文字の字幅（ポイント数）']]),
        code(declaration,'c'),p('単語幅は各文字の文字幅の和であり，関数word_widthで求める。どの単語幅も行幅を超えない。単語の追加で行幅を超えるときは，次の行の先頭にその単語を出力する。単語は空白を含まない。単語間には1文字の空白を出力し，行末には空白を置かない。'),
        p('教材での編集　各単語は1文字以上とし，使用する各文字はchar_listにちょうど一度含まれる。行幅，文字幅，空白幅は正のintで，行幅＋最大単語幅＋空白幅はINT_MAX以下とする。各配列の使用添字はintの範囲に収まる。'),
        draw('6-words',index),
      ]},
      {page:25,blocks:[p('〔プログラム〕'),code(program(negated),'c')]},
      {page:26,blocks:[p('設問　プログラム中の空欄に入れる正しい答えを，解答群の中から選べ。')],
        banks:[bank('a',loop,'エ','c'),bank('bc',width,'イカ','c'),bank('d',lookup,negated?'エ':'イ','c')]},
    ],explanation:'単語列は最後のNULLまで読み，各単語幅を現在の幅に加える。最初の語だけは加算後の値が単語幅に等しい。次の語からは空白幅も加え，収まらなければ新しい行の幅を今回の単語幅に戻す。例の'+words.join('，')+'の間にも行末を除いて一つずつ空白が入る。'+
      (negated?'検索条件全体を否定しているので，文字が一致するかの比較を空欄に置き，不一致の間は添字を進める。':'文字ポインタが指す1文字と構造体のchar_pが異なる間，文字一覧の添字を進める。')};
  });
