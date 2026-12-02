import { code, p, table } from './definition';
import { bank, createLanguageDefinition, page } from './legacy-2007-spring-pm-10-13-support';

const names = ['Bishops','Kings','Knights','Pawns','Queens','Rooks'];
// Every six-team league has the same total number of wins and losses.
const leagues = [
  { games: 50, wins: [27,33,27,12,32,19], dense: false },
  { games: 20, wins: [8,11,8,13,13,7], dense: true },
  { games: 30, wins: [16,20,12,12,11,19], dense: false },
  { games: 40, wins: [12,23,23,16,20,26], dense: true },
];
const record = `typedef struct {                 /* 勝敗情報 */
    char   name[MAX_LENGTH+1];   /* チーム名 */
    int    wins;                 /* 勝ち数 */
    int    losses;               /* 負け数 */
    double average;              /* 勝率 */
} RECORD;`;
const program1 = String.raw`#include <stdio.h>
#define TEAMNUM 6                /* チーム数 */
#define MAX_LENGTH 10            /* チーム名の長さの上限 */

${record}

void calcAverage();
void print();

RECORD team[TEAMNUM];

void calcAverage(){
    int i, total;
    for(i = 0; i < TEAMNUM; i++){
        total = team[i].wins + team[i].losses;
        if(［a］){
            team[i].average = 0.0;
        } else {
            ［b］;
        }
    }
}

void print(){
    int i;
    calcAverage();
    printf("チーム名   勝ち  負け    勝率\n");
    for(i = 0; i < TEAMNUM; i++){
        printf("%-10s %4d  %4d    %5.3f\n",
          team[i].name, team[i].wins, team[i].losses, team[i].average);
    }
}`;
const program2 = String.raw`void printRank();
void sort(RECORD *[TEAMNUM]);

void printRank(){
    int i;
    int rank = 1;
    RECORD *pTeam[TEAMNUM];

    calcAverage();
    for(i = 0; i < TEAMNUM; i++){
        ［c］;
    }
    sort(pTeam);
    printf("順位   チーム名   勝ち  負け    勝率\n");
    for(i = 0; i < TEAMNUM; i++){
        if(i > 0){
            if(pTeam[i]->average != pTeam[i-1]->average){
                ［d］;
            }
        }
        printf("%1d    %-10s %4d  %4d    %5.3f\n", rank,
               ［e］->name, ［e］->wins,
               ［e］->losses, ［e］->average);
    }
}`;
const options = {
  a: ['team[i].average < 0.0','team[i].average > 0.0','total != 0','total == 0'],
  b: ['(double)team[i].average = team[i].wins / total','team[i].average = (double)(team[i].wins / total)',
      'team[i].average = (double)team[i].wins / total','team[i].average = team[i].wins / total'],
  c: ['pTeam[i] = &team[i]','pTeam[i] = team','team[i] = **pTeam','team[i] = *pTeam[i]'],
  d: ['rank++','rank = i','rank = i + 1','rank = TEAMNUM - (i + 1)','rank = TEAMNUM - i'],
  e: ['(&team[i])','(&team[rank])','pTeam[i]','pTeam[rank]'],
};
export const q10 = createLanguageDefinition(10, 'Cによるリーグ戦の勝敗表と順位','対戦成績と同順位の扱い','abcde','エウアウウ',
  '原設問の二つのプログラムと五つの空欄を保ち、勝敗数と同率の次の順位を変えます。原冊子p.35の出力文に教材編集として閉じ括弧とセミコロンを補いました。', index => {
    const league = leagues[index];
    const teams = league.wins.map((wins,i) => [names[i],String(wins),String(league.games-wins),(wins/league.games).toFixed(3)]);
    const sorted = teams.slice().sort((a,b) => Number(b[1])-Number(a[1]));
    let rank = 1;
    const ranked = sorted.map((row,i) => {
      if (i > 0 && row[1] !== sorted[i-1][1]) rank = league.dense ? rank+1 : i+1;
      return [String(rank), ...row];
    });
    const rankRule = league.dense ? '同率は同順位とし、その次の勝率には直前の順位に1を加えた順位を付ける。'
      : '同率は同順位とし、その次の順位は上にいるチームの数に1を加えた値とする。';
    return { pages: [
      page(34, [
        p('当時の試験では問10～13の4問から1問を選ぶ。複数を選んだ答案は、最初の1問が採点対象となる。'),
        p('次のCプログラムの説明及びプログラムを読んで、設問1、2に答えよ。'),
        p('〔プログラムの説明〕リーグ戦の勝敗表を出力する。'),
        p('(1) 勝敗表の出力例を図1に示す。'),
        table('図1　勝敗表の出力例',['チーム名','勝ち','負け','勝率'],teams),
        p('(2) チームの勝敗情報は構造体RECORDで表現する。引き分けはない。'),code(record,'c'),
        p('全チームの勝敗情報はRECORDの配列teamに格納されている。チーム名、勝ち数、負け数は格納されているが、勝率はまだ計算されていない。'),
        p('(3) void calcAverage() は全チームの勝率を計算し、それぞれのメンバaverageに格納する。試合数が0の場合は0.0とする。void print() は勝敗表を出力する。'),
      ]),
      page(35,[
        p('〔プログラム1〕教材編集：原冊子p.35で末尾の記号を判読できないprintf文に、閉じ括弧とセミコロンを補った。'),
        code(program1,'c'),p('設問1　プログラム1中の空欄に入れる正しい答えを、各解答群から選べ。'),
      ],[bank(1,'a',options.a,'エ','c')]),
      page(36,[
        p('設問2　関数printRankは、順位の項目を加え、勝率の高いチームから順に出力する。'+rankRule),
        table('図2　勝率順の勝敗表の出力例',['順位','チーム名','勝ち','負け','勝率'],ranked),
        p('(1) TEAMNUM個の要素をもつポインタ配列pTeamを定義する。'),
        p('(2) 配列teamの各要素のアドレスを、先頭から順に配列pTeamの各要素へ格納する。これによってteam[i].averageをpTeam[i]->averageとしても参照できる。'),
        p('(3) 配列team自体を整列する代わりにpTeamの要素を整列し、勝率順の勝敗表を出力する。'),
        p('void sort(RECORD *pTeam[TEAMNUM]) は定義済みである。各要素がRECORD型の構造体へのポインタである配列pTeamを、勝率の降順に整列する。'),
        p('プログラム2中の空欄に入れる正しい答えを、各解答群から選べ。'),
      ],[bank(1,'b',options.b,'ウ','c')],[-1]),
      page(37,[p('〔プログラム2〕'),code(program2,'c')],[
        bank(2,'c',options.c,'ア','c'),bank(2,'d',options.d,league.dense?'ア':'ウ','c'),bank(2,'e',options.e,'ウ','c'),
      ]),
    ], explanation:'試合数が0なら0.0を代入し、それ以外では勝ち数をdoubleに変換してから総試合数で割る。pTeam[i]にはteam[i]のアドレスを入れ、並べ替え後もpTeam[i]の参照先を表示する。勝率が前と同じときはrankを維持し、異なるときは'+
      (league.dense?'1を加える。同率の人数によらず次の順位は一つだけ進む。':'i+1を代入する。添字iは、その行より前にいるチームの数に等しい。'),
    };
  });
