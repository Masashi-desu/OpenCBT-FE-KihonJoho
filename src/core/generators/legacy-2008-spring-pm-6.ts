import { code, p } from './definition';
import { bank, draftQuestion } from './legacy-2008-spring-pm-06-09-support';
import { documentCases } from './legacy-2008-spring-pm-6-model';
import { drawing } from './legacy-2008-spring-pm-06-09-figures';

export function markupProgram(index: number): [string, string] {
  const { marker, maxTitles, maxLength, start, heading } = documentCases[index];
  const literal = "'" + (marker === '\\' ? '\\\\' : marker) + "'";
  return [
String.raw`#include <stdio.h>
#include <string.h>

#define MRNUM ${maxTitles}     /* 参考資料名の最大個数 */
#define MRLNG ${maxLength}    /* 参考資料名の最大文字数 */
#define MARK  ${literal}   /* 参考資料名の囲み文字 */

void markup_reference(const char *, const char *);

void markup_reference(const char *in_filename,
                      const char *out_filename){
   FILE *ifp, *ofp;
   char ref_name[MRLNG + 1], ref_name_tbl[MRNUM][MRLNG + 1];
   int ch, i, ref_num = 0;

   ifp = fopen(in_filename, "r");
   if (ifp == NULL) return;
   ofp = fopen(out_filename, "w");
   if (ofp == NULL) { fclose(ifp); return; }
   while((ch = fgetc(ifp)) != EOF){
      if(${index % 2 === 0 ? '［a］' : '!(［a］)'})
         fputc(ch, ofp);
      else{
         for(i = 0; i <= MRLNG; i++){
            int next = fgetc(ifp);
            if(next == EOF) goto done;
            ref_name[i] = (char)next;
            if(ref_name[i] == MARK) break;
         }
         if(i > MRLNG) goto done;
         ［b］ = '\0';
         for(i = 0; i < ref_num; i++)
            if(strcmp(ref_name, ref_name_tbl[i]) == 0)
               break;`,
String.raw`         if(［c］){
            if(ref_num >= MRNUM) goto done;
            strcpy(ref_name_tbl[ref_num], ref_name);
            ref_num++;
         }
         fprintf(ofp, "[%d]", ［d］);
      }
   }
   fprintf(ofp, "\n\n${heading}\n");
   for(i = 0; i < ref_num; i++)
      fprintf(ofp, "[%d] %s\n", i + ${start}, ref_name_tbl[i]);
done:
   fclose(ifp);
   fclose(ofp);
}`];
}

export const q6 = draftQuestion(6, 'C：文書から参考資料名を抽出し参照番号に置換する',
  '囲み文字・参照番号の初期値・参考資料名の容量', 'エイエア',
  '囲み文字で資料名を抽出し，文字列を終端し，初出の資料名だけを登録し，一覧順と同じ参照番号に置き換える4欄を保持。囲み文字と参照番号の初期値，資料名と上限を変更し，実行例・コード・解説を連動させる。編集版ではfgetcの結果をintのままEOFと比較し、ファイルと配列の範囲も確認する。', (index) => {
    const { marker, maxTitles, maxLength, start, heading } = documentCases[index];
    const [body, continuation] = markupProgram(index);
    return {
      pages: [
        { page: 22, blocks: [
          p('次の問6から問9までの4問については，この中から1問を選択し，答案用紙の選択欄の「選」をマークして解答してください。なお，2問以上選択した場合には，はじめの1問について採点します。'),
          p('問6　次のCプログラムの説明及びプログラムを読んで，設問に答えよ。'),
          p('教材編集版。原冊子p.23の外側の読取り変数chをintにしてEOFを区別する。ファイルを開けたか、資料名の読取りが終端と容量内に収まったかも空欄外で確認する。入力は記載の文字を1文字1バイトで表し、資料名の囲みは対になり、入出力は別ファイルとする。例の図では枠幅に合わせ文章を折り返す。'),
          p('〔プログラムの説明〕'),
          p('関数 markup_reference は，文書から参考資料名を抜き出して，参照番号に置き換えるとともに，文書の末尾に参考資料名の一覧を追加して，出力するプログラムである。'),
          p('(1) 元の文書中では，参考資料名は文字 “' + marker + '” で囲まれている。文字 “' + marker + '” がこれ以外の用途で使用されることはない。'),
          p('(2) 参照番号は，元の文書中の異なる参考資料名に対して，出現順に ' + start + ' から順に割り当てる番号である。'),
          p('(3) プログラムの実行例は，図のとおりである。図中の，処理後の文書の例に示すように，参考資料名の一覧は，“' + heading + '” 以降に，参照番号と参考資料名を対にして出力する。'),
          drawing('6-example', index),
        ] },
        { page: 23, blocks: [
          p('(4) 参考資料名は ' + maxLength + ' 文字以下であり，途中で改行されることはない。個数は ' + maxTitles + ' 以下である。'),
          p('(5) 元の文書に含まれる文字は，次のとおりである。'),
          p('① 英数字'),
          p(String.raw`② 図形文字（!"#%&'()*+,-./:;<=>?[\]^_{|}~）`),
          p('③ 空白文字'), p('④ 改行文字'),
          p('(6) 関数 markup_reference の引数は，次のとおりである。ただし，ファイルの名称に誤りはないものとする。'),
          p('in_filename　元の文書が格納されているファイルの名称'),
          p('out_filename　処理後の文書を格納するファイルの名称'),
          p('〔プログラム〕'), code(body, 'c'),
        ] },
        { page: 24, blocks: [code(continuation, 'c'), p('設問　プログラム中の空欄に入れる正しい答えを，解答群の中から選べ。')],
          banks: [
            bank('a', [String.raw`ch == '\0'`, String.raw`ch != '\0'`, 'ch == MARK', 'ch != MARK', 'ref_num == 0', 'ref_num != 0'], index % 2 === 0 ? 'エ' : 'ウ', 'c'),
            bank('b', ['ch', 'ref_name[i]', 'ref_name[i + 1]', 'ref_name[i - 1]', '*ref_name'], 'イ', 'c'),
            bank('c', ['i == 0', 'i != 0', 'i < ref_num', 'i >= ref_num', 'ref_num == 0'], 'エ', 'c'),
            bank('d', ['i + ' + start, 'ref_num + ' + start, '&i + ' + start, '&ref_num + ' + start], 'ア', 'c'),
          ],
        },
      ],
      explanation: [
        (index % 2 === 0 ? 'aはMARKとの不一致。' : 'aはMARKとの一致で、外側の否定が付く。') + '囲み文字以外は出力ファイルにそのまま送る。囲み文字に出会った場合だけ資料名の読取りに入る。',
        'b：閉じる囲み文字を読んだ位置 i をヌル文字で上書きし，資料名をCの文字列として終端する。',
        'c：既登録の資料名と一致してループを抜けた場合は i < ref_num。最後まで一致しなければ i は ref_num に達するので，新しい資料名を登録する。',
        'd：一致した行又は新しく登録した行の添字 i に ' + start + ' を加えた値が参照番号であり，一覧側でも同じ加算を行う。',
        '外側の読取り結果をintで保持するので、EOFと読んだ文字を区別できる。',
      ].join('\n'),
    };
  });
