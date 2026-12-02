import { code, p, table } from './definition';
import { bank, draftQuestion, type Page } from './legacy-2005-autumn-pm-06-09-support';

const conditions = [
  { width: 12, cancelled: 999999 }, { width: 10, cancelled: 999998 },
  { width: 8, cancelled: 888888 }, { width: 14, cancelled: 999997 },
];
const loopChoices = [
  '(m_sts == EOF) && (t_sts == EOF)', '(m_sts == EOF) || (t_sts == EOF)',
  '(m_sts != EOF) && (t_sts != EOF)', '(m_sts != EOF) || (t_sts != EOF)',
  'm_sts == EOF', 'm_sts != EOF', 't_sts == EOF', 't_sts != EOF',
];
const outputChoices = ['om_usrid', 't_usrid'].flatMap(user => ['om_magid', 't_magid'].flatMap(magazine =>
  ['om_ldate', 't_ldate'].map(date => [user, magazine, date].join(', '))));

function program(width: number) {
  return String.raw`#include <stdio.h>
#include <string.h>

void update_master(char *, char *, char *, int, int);

void update_master(char *omf_name, char *trf_name,
                   char *nmf_name, int b_year, int b_month)
{
    FILE *oldmf,       /* 旧定期購読者マスタファイル */
         *trf,         /* トランザクションファイル */
         *newmf;       /* 新定期購読者マスタファイル */
    char om_usrid[${width + 1}], om_magid[${width + 1}], t_usrid[${width + 1}], t_magid[${width + 1}];
    long b_date, om_ldate, t_ldate, m_sts, t_sts, flg;

    oldmf = fopen(omf_name, "r");
    trf = fopen(trf_name, "r");
    newmf = fopen(nmf_name, "w");
    b_date = b_year * 100 + b_month;
    m_sts = fscanf(oldmf, "%${width}s %${width}s %6ld\n",
                   om_usrid, om_magid, &om_ldate);
    t_sts = fscanf(trf, "%${width}s %${width}s %6ld\n",
                   t_usrid, t_magid, &t_ldate);

    while (［a］) {
        if ( m_sts == EOF )
            flg = 1;
        else if ( t_sts == EOF )
            flg = -1;
        else if ( (flg = strcmp(om_usrid, t_usrid)) == 0 )
            flg = strcmp(om_magid, t_magid);

        if ( flg < 0 ) {
            if ( om_ldate >= b_date )
                fprintf(newmf, "%${width}.${width}s %${width}.${width}s %06ld\n", ［b］);
            m_sts = fscanf(oldmf, "%${width}s %${width}s %6ld\n",
                           om_usrid, om_magid, &om_ldate);
        } else {
            if (［c］)
                fprintf(newmf, "%${width}.${width}s %${width}.${width}s %06ld\n", ［d］);
            if ( flg == 0 )
                m_sts = fscanf(oldmf, "%${width}s %${width}s %6ld\n",
                               om_usrid, om_magid, &om_ldate);
            t_sts = fscanf(trf, "%${width}s %${width}s %6ld\n",
                           t_usrid, t_magid, &t_ldate);
        }
    }
    fclose(oldmf);
    fclose(trf);
    fclose(newmf);
}`;
}

export const q6 = draftQuestion(6, 'C：月刊誌の購読マスタの突合せ更新',
  '購読者・雑誌コードの長さと購読打切りのコード', 'a=エ b=ア c=カ d=ク',
  '元の複合キーによる昇順マージと原解答群を維持する。レコードのコード長と、通常の年月に一致しない購読打切りコードに応じて、本文・入出力・記憶域・打切り判定を変える。' +
  'b/dの出力元及び処理の役割は一貫しているので記号順は固定する。購読終了年月の先頭0を維持する編集を表示する。',
  index => {
    const { width, cancelled } = conditions[index];
    const checks = ['b_date', 'om_ldate', 't_ldate'].flatMap(variable =>
      ['==', '!='].map(operator => variable + ' ' + operator + ' ' + cancelled));
    const pages: Page[] = [
      { page: 25, blocks: [
        p('問6～問9の4問から1問を選択する。複数を選択した場合は，はじめの1問を採点する。'),
        p('問6　次のCプログラムの説明及びプログラムを読んで，設問に答えよ。'),
        p('〔プログラムの説明〕関数update_masterは，処理年月を与えて，月刊誌の定期購読者マスタファイルを更新する。'),
        table('（1）update_masterの引数', ['引数', '意味'], [
          ['omf_name', '旧定期購読者マスタファイル名'], ['trf_name', 'トランザクションファイル名'],
          ['nmf_name', '新定期購読者マスタファイル名'], ['b_year', '処理年月の西暦年'], ['b_month', '処理年月の月'],
        ]),
        table('（2）新旧マスタ及びトランザクション共通のレコード様式',
          ['購読者コード', '空白', '雑誌コード', '空白', '購読終了年月'],
          [[width + 'けた', '1けた', width + 'けた', '1けた', '6けた']]),
        p('購読者コードと雑誌コードは，空白を含まない' + width + '文字の英数字列。購読終了年月はYYYYMM形式の6桁数字列で，各レコードは改行文字で終わる。購読者コードを第1キー，雑誌コードを第2キーとして昇順に整列されている。購読者は複数誌を購読できるが，同一誌を重複して購読しない。'),
        p('（3）旧マスタ及びトランザクションのレコードに誤りはないものとする。'),
        p('教材での編集　原冊子p.27の出力書式2か所で，数値として読み込んだ購読終了年月を先頭の0を含む6桁の数字列として書き戻すため，空白埋めを0埋めに変えた。処理年月を表す整数はintの範囲に収まる。入力・出力ファイルは正常に開け，レコードの読み書きは成功するものとする。'),
      ] },
      { page: 26, blocks: [
        p('（4）トランザクションには新規購読，購読期間延長及び購読打切りがある。新規・延長の終了年月は処理年月以降。打切りの終了年月欄は“' + cancelled + '”となっている。'),
        p('（5）旧マスタ中の購読者コードと雑誌コードの組合せがトランザクションに含まれていないレコード，及びトランザクション中のすべてのレコードを抽出する。'),
        p('（6）抽出したうち，終了年月が処理年月以降であり，かつ“' + cancelled + '”ではないものだけを新マスタに出力する。'),
        p('（7）strcmpはstring1とstring2を文字列として比較する。string1が小さければ負，等しければ0，大きければ正の値を返す。'),
        code('int strcmp(char *string1, char *string2)', 'c'),
      ] },
      { page: 27, blocks: [p('〔プログラム〕'), code(program(width), 'c')] },
      { page: 28, blocks: [p('設問　プログラム中の［　］に入れる正しい答えを，解答群の中から選べ。')],
        banks: [bank('a', loopChoices, 'エ', 'c'), bank('bd', outputChoices, 'アク', 'c'), bank('c', checks, 'カ', 'c')] },
    ];
    return { pages, explanation: '二つのファイルを順に突き合わせる。aはどちらか一方に未処理のレコードがあれば続ける論理和。旧マスタのキーが先なら，bで旧マスタの三項目を出力して旧側だけを進める。' +
      '同一キー又はトランザクション側が先のときは，トランザクションの終了年月が打切りコード' + cancelled +
      'と異なることをcで確認する。新規・延長は処理年月以降と保証されている。dはトランザクションの三項目であり，同一キーなら旧側のレコードも読み進める。' };
  }, 'fixed');
