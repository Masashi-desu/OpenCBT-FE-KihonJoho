import { code, p, table } from './definition';
import { autumnLanguageFigure, autumnLanguageQuestion, bank, page } from './legacy-2005-autumn-pm-10-13-support';

const settings = [
  { descending: true, marks: [25,50,67,38,75,47,71] },
  { descending: false, marks: [58,32,84,73,56,34,91] },
  { descending: false, marks: [66,87,45,19,82,38,75] },
  { descending: true, marks: [91,62,73,48,66,58,84] },
];
export const studentGraph = autumnLanguageFigure(10, 'student-record-links', '図3　データ構造例', index => {
  const [, , , first, second, begin, next] = settings[index].marks;
  return { scores: [first, second, begin, next],
    alt: 'student[0] 設計花子 → 得点' + first + '（courseName[2] 数値解析）→次へ。' +
      'student[1] 情報太郎 → 得点' + second + '（courseName[0] 情報処理1）→次へ。' +
      'student[2] 開発次郎 → 得点' + begin + '（courseName[1] 情報処理2）→ 得点' + next +
      '（courseName[2] 数値解析）→次へ。学生の先頭はrFirstCourse，成績の次はrNextCourse，科目名は文字列へのポインタcourseName。' };
});
const preamble = `#include <stdio.h>
#include <stdlib.h>
#define NUM_STUDENT 15000 /* 学生数 */
#define NUM_COURSE 2000   /* 科目数 */
#define MAX_WORD_LENGTH 21

struct RECORD {                /* 成績情報 */
    char *courseName;          /* 科目名へのポインタ */
    short score;               /* 得点 */
    struct RECORD *rNextCourse;
                               /* 次の履修科目の成績情報へのポインタ */
};

struct STUDENT {               /* 学生情報 */
    char studentName[MAX_WORD_LENGTH];
                               /* 学生氏名 */
    struct RECORD *rFirstCourse;
                               /* 一つ目の履修科目の成績情報へのポインタ */
} student[NUM_STUDENT];

char courseName[NUM_COURSE][MAX_WORD_LENGTH];

void init(void);
void regist(int, int, short);
void writeCourses(void);`;
const functions = String.raw`void init(void){
    FILE *fStudent = fopen("student.txt", "r");
    FILE *fCourse = fopen("course.txt", "r");
    FILE *fRecord = fopen("record.txt", "r");
    int studentKey, courseKey, score;
    while(fscanf(fCourse, "%d", &courseKey) != EOF){
        fscanf(fCourse, "%20s", courseName[courseKey]);
    }
    while(fscanf(fStudent, "%d", &studentKey) != EOF){
        fscanf(fStudent, "%20s", student[studentKey].studentName);
        student[studentKey].rFirstCourse = NULL;
    }
    while(fscanf(fRecord, "%d %d %d", &courseKey, &studentKey,
                                      &score) != EOF){
        regist(courseKey, studentKey, (short)score);
    }
    fclose(fStudent);
    fclose(fCourse);
    fclose(fRecord);
}

void regist(int courseKey, int studentKey, short s){
    struct RECORD *p;                           /* α */
    if ((p = (struct RECORD *)malloc(sizeof(struct RECORD)))
                                                       == NULL){
        printf("メモリエラーです\n");
        exit(-1);
    }
    p->rNextCourse = student[studentKey].rFirstCourse; /* β */
    student[studentKey].rFirstCourse = ［a］;           /* β */
    p->courseName = ［b］;
    p->score = s;
}

void writeCourses(void){
    FILE *fOutput = fopen("output.txt", "w");
    struct RECORD *p;
    int i;
    for (i = 0; i < NUM_STUDENT; i++){
        fprintf(fOutput, "%05d %-24s ", i,
                         student[i].studentName);
        p = student[i].rFirstCourse;
        while(p != NULL){
            fprintf(fOutput, "%-24s %3d ", ［c］);
            p = p->rNextCourse;
        }
        fprintf(fOutput, "\n");
    }
    fclose(fOutput);
}`;
const changedAlpha = 'struct RECORD *p;\nstruct RECORD *q;';
const changedBeta = `q = student[studentKey].rFirstCourse;
if (［d］){
    p->rNextCourse = q;
    student[studentKey].rFirstCourse = ［a］;
} else {
    while(［e］){
        q = q->rNextCourse;
    }
    p->rNextCourse = q->rNextCourse;
    q->rNextCourse = ［a］;
}`;
const pair = (first: string, second: string) => first + ', ' + second;
const conditions = [
  'q != NULL && q->score < s', 'q != NULL && q->score > s',
  'q == NULL || q->score < s', 'q == NULL || q->score > s',
  'q->rNextCourse != NULL && q->rNextCourse->score < s',
  'q->rNextCourse != NULL && q->rNextCourse->score > s',
  'q->rNextCourse == NULL || q->rNextCourse->score < s',
  'q->rNextCourse == NULL || q->rNextCourse->score > s',
];
export const q10 = autumnLanguageQuestion(10, 'C：履修科目別の成績リスト',
  '得点例と成績一覧の整列方向', 'abc2de', 'a=エ b=エ c=キ 設問2=エ d=ウ e=カ',
  '学生の単方向リストと科目名を共有する文字列ポインタの構成，入力の3ファイル，登録順から出力順への変換を保つ。' +
  '得点と設問3の要求する順序を変え，図1～3と挿入位置及び正答を連動する。氏名と科目名の上限を受験前に示す。',
  index => {
    const { descending, marks } = settings[index], order = descending ? '降順' : '昇順';
    return { pages: [
      page(40, [
        p('問10〜問13の4問から1問を選択する。複数を選択した場合は，はじめの1問を採点する。'),
        p('問10　次のCプログラムの説明及びプログラムを読んで，設問1～3に答えよ。'),
        p('〔プログラムの説明〕ある大学の成績出力プログラムである。（1）学期終了時の学生ごとの履修科目成績一覧を図1の様式で出力する。学生数は15,000，科目数は2,000，得点は0～100の整数である。'),
        table('図1　履修科目成績一覧のレコード様式', ['学生キー','学生氏名','科目名','得点','科目名','得点','…','科目名','得点'],
          [['02498','基本五郎','情報処理2',String(marks[0]),'化学実験',String(marks[1]),'…','英会話基礎1',String(marks[2])]]),
        p('（2）出力に使う3種類のファイルを図2に示す。'),
        table('図2　科目ファイル course.txt', ['科目キー','科目名'],
          [['0000','情報処理1'],['0001','情報処理2'],['0002','数値解析'],['…','…'],['0752','化学実験'],['…','…'],
            ['1997','英会話基礎3'],['1998','英会話基礎4'],['1999','英語応用']]),
        table('図2　学生ファイル student.txt', ['学生キー','学生氏名'],
          [['00000','設計花子'],['00001','情報太郎'],['00002','開発次郎'],['…','…'],['02498','基本五郎'],['…','…'],
            ['14997','試験守'],['14998','単元三郎'],['14999','言語大輔']]),
        table('図2　成績情報ファイル record.txt', ['科目キー','学生キー','得点'],
          [['1932','00472','34'],['1932','09755','79'],['0357','10253','41'],['…','…','…'],['0752','02498',String(marks[1])],
            ['…','…','…'],['0173','13712','13'],['0173','00638','78'],['0173','03581','61']]),
        p('教材での編集　学生氏名と科目名は空白を含まない1～20バイトの文字列とする。終端を含めて21バイトの欄に収めるため，原冊子p.43の二つの文字列入力にも上限20を補った。標準Cで引数なしの関数宣言を(void)で明示する。科目キーは0～1999，学生キーは0～14999。各マスタには各キーを1回ずつ記録し，成績は登録済みのキーを参照する。ファイルの開閉・読書きは成功する。'),
      ]),
      page(41, [
        p('（3）関数initが3ファイルを読み，学生ごとの成績リストを作る。科目キーcourseKeyの科目名はcourseName[courseKey]に保持する。学生キーstudentKeyのSTUDENT構造体には，氏名studentNameと成績リストの先頭rFirstCourseを格納する。RECORDは得点score，科目名へのポインタcourseName，次の履修科目の成績へのポインタrNextCourseをもつ。'),
        studentGraph.block(index),
      ]),
      page(42, [
        p('（4）regist(int courseKey, int studentKey, short s)は新しい成績を生成し，得点sと学生・科目の対応を設定する。writeCourses()は全学生の履修科目成績一覧をファイルに書き出す。'),
        p('（5）void *malloc(size_t size)はsizeバイトを割り当て，その領域へのポインタを返す。割当てに失敗するとNULLを返す。'),
        p('〔プログラム〕'), code(preamble, 'c'),
      ]),
      page(43, [code(functions, 'c')]),
      page(44, [
        p('設問1　プログラム中の［　］に入れる正しい答えを，各解答群の中から選べ。'),
        p('設問2　図1の履修科目成績一覧について，科目名の出力順として正しい答えを選べ。'),
      ], [bank(1, 'a', ['&p','&p++','NULL','p','p++'], 'エ', 'c'),
        bank(1, 'b', ['&courseName','*courseName[courseKey]','courseName','courseName[courseKey]','p->rNextCourse->courseName'], 'エ', 'c'),
        bank(1, 'c', [pair('&p->courseName','&p->score'),pair('&p->courseName','p->score'),pair('*p->courseName','*p->score'),
          pair('*p->courseName','p->score'),pair('p->courseName','&p->score'),pair('p->courseName','*p->score'),
          pair('p->courseName','p->score')], 'キ', 'c'),
        { ...bank(2, '2', ['科目キーの値が小さい科目ほど先に出力される。','科目キーの値が小さい科目ほど後に出力される。',
          '先に関数registで登録した科目ほど先に出力される。','先に関数registで登録した科目ほど後に出力される。',
          '履修者数の少ない科目ほど先に出力される。','履修者数の少ない科目ほど後に出力される。'], 'エ'), ownLabel:'設問2 解答群' }]),
      page(45, [p('設問3　図1の履修科目成績一覧を得点の' + order + 'で出力するため，関数registのαとβを次のように変更する。［a］には設問1の正しい答えが既に入っているものとする。［d］［e］に入れる正しい答えを解答群から選べ。'),
        p('αを置換'), code(changedAlpha, 'c'), p('βを置換'), code(changedBeta, 'c'),
      ], [bank(3, 'de', conditions, descending ? 'ウカ' : 'エオ', 'c')]),
    ], explanation: 'aは確保した成績ノードpそのものをリストの新しい先頭に記録する。bは当該科目名の先頭を示すcourseName[courseKey]。cには文字列へのポインタと整数の得点を渡す。' +
      '設問2の登録は常に先頭に挿すので，同じ学生では先に登録した科目ほど後に出る。設問3の' + order + 'では，空リスト又は先頭の得点が新しい得点より' +
      (descending ? '小さい' : '大きい') + '場合に先頭へ入れる。それ以外は，次のノードが存在しその得点が新しい得点より' +
      (descending ? '大きい' : '小さい') + '間だけ進み，qとその次の間へpを挿入する。' };
  });
