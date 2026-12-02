import { code, p } from './definition';
import { bank, createLanguageDefinition, languageFigure, page } from './legacy-2008-spring-pm-10-13-support';

const elections = [
  { votes:[1000,550,350,100], seats:15 },
  { votes:[820,630,470,110], seats:12 },
  { votes:[645,645,380,225], seats:10 },
  { votes:[982,682,498,295], seats:16 },
] as const;
const partyNames = ['A党','B党','C党','D党'];
export const example = languageFigure(11,'example','表1　各党の得票と議席配分の例',i=>{
  const {votes,seats}=elections[i], counts=Array<number>(4).fill(0);
  const quotients = votes.flatMap((votes,party)=>Array.from({length:seats},(_,j)=>({votes,party,d:j+1})));
  quotients.sort((a,b)=>b.votes*a.d-a.votes*b.d || a.party-b.party || a.d-b.d);
  const ranks = new Map<string,number>();
  for(const [index,item] of quotients.slice(0,seats).entries()){
    counts[item.party]++;
    ranks.set(item.party+'/'+item.d,index+1);
  }
  const depths=i===0?[9,6,5,4]:counts.map(n=>Math.min(n+1,seats));
  const rows:string[][]=[['得票数',...votes.map(v=>v.toLocaleString('en-US'))]];
  for(let d=1;d<=Math.max(...depths);d++){
    rows.push(['÷'+d,...votes.map((v,j)=>{
      if(d>depths[j])return '';
      const rank=ranks.get(j+'/'+d);
      return Math.floor(v/d).toLocaleString('en-US')+(rank?'（'+rank+'）':'');
    })]);
  }
  rows.push(['獲得議席数',...counts.map(String)]);
  return {kind:'tables',tables:[{headings:['',...partyNames],rows}],
    alt:'議席定数'+seats+'。各欄はA～D党順。括弧内は当選順。'+rows.map(row=>row.join('｜')).join('。')};
});
const fileFormats = [
  languageFigure(11,'input','図1　得票ファイルVOTE-Fのレコード様式',()=>({
    kind:'tables', tables:[{headings:['政党名（20けた）','得票数（10けた）'],rows:[['政党ごとに1件','得票した政党分並ぶ。']]}],
    alt:'得票ファイルは政党ごとに1件。政党名20けた、得票数10けた。'
  })),
  languageFigure(11,'print','図2　政党別獲得議席数リストファイルPRINT-Fの印字様式',()=>({
    kind:'tables',tables:[{headings:['政党名','獲得議席数'],rows:[['XXX … XXX','ZZ9'],['XXX … XXX','ZZ9'],['…','…']]}],
    alt:'見出しは政党名と獲得議席数。印字欄は党名20文字・5文字の間隔・3桁の議席数。'
  })),
] as const;
const source = `DATA DIVISION.
FILE SECTION.
FD  VOTE-F.
01  VOTE-R.
    05  V-PARTY-NAME      PIC X(20).
    05  V-VALUE           PIC 9(10).
FD  PRINT-F.
01  PRINT-R.
    05  P-PARTY-NAME      PIC X(20).
    05  FILLER            PIC X(05).
    05  P-SEATS           PIC ZZ9.
SD  SORT-F.
01  SORT-R.
    05  S-PARTY-NAME      PIC X(20).
    05  S-VPOINT          PIC 9(10)V9(6).
WORKING-STORAGE SECTION.
01  EOF-SW                PIC 9(01).
01  FOUND-SW              PIC 9(01).
01  SEAT-CNT              PIC 9(04).
01  RESULT-INFO.
    05  R-CNT             PIC 9(03).
    05  R-TBL             OCCURS 50.
        10  R-PARTY-NAME  PIC X(20).
        10  R-SEATS       PIC 9(10).
01  WK-I                  PIC 9(10).
LINKAGE SECTION.
01  NUM-SEATS             PIC 9(03).
PROCEDURE DIVISION USING NUM-SEATS.
MAIN-CTL.
    MOVE 0 TO R-CNT.
    SORT SORT-F ［a］ WITH DUPLICATES IN ORDER
        INPUT  PROCEDURE S-INPUT-PROC
        OUTPUT PROCEDURE S-OUTPUT-PROC.
    PERFORM PRINT-PROC.
    EXIT PROGRAM.
S-INPUT-PROC.
    OPEN INPUT VOTE-F.
    MOVE 0 TO EOF-SW.
    PERFORM UNTIL EOF-SW = 1
        READ VOTE-F AT END MOVE 1 TO EOF-SW
                    NOT AT END
                    PERFORM VARYING WK-I FROM 1 BY 1
                            UNTIL WK-I > NUM-SEATS
                        MOVE V-PARTY-NAME TO S-PARTY-NAME
                        DIVIDE V-VALUE BY WK-I GIVING S-VPOINT
                        RELEASE SORT-R
                    END-PERFORM
        END-READ
    END-PERFORM.
    CLOSE VOTE-F.
S-OUTPUT-PROC.
    MOVE 0 TO EOF-SW.
    PERFORM VARYING SEAT-CNT FROM 1 BY 1
            ［b］
        RETURN SORT-F AT END MOVE 1 TO EOF-SW
                      NOT AT END PERFORM REGIST-RTBL
        END-RETURN
    END-PERFORM.
REGIST-RTBL.
    MOVE 0 TO FOUND-SW.
    PERFORM VARYING WK-I FROM 1 BY 1
            UNTIL WK-I > R-CNT OR FOUND-SW = 1
        IF S-PARTY-NAME = R-PARTY-NAME(WK-I) THEN
            ［c］
            MOVE 1 TO FOUND-SW
        END-IF
    END-PERFORM.
    IF FOUND-SW = 0 THEN
        ADD 1 TO R-CNT
        MOVE S-PARTY-NAME TO R-PARTY-NAME(R-CNT)
        ［d］
    END-IF.
PRINT-PROC.
    OPEN OUTPUT PRINT-F.
    PERFORM VARYING WK-I FROM 1 BY 1 UNTIL WK-I > R-CNT
        MOVE SPACE TO PRINT-R
        MOVE R-PARTY-NAME(WK-I) TO P-PARTY-NAME
        MOVE R-SEATS     (WK-I) TO P-SEATS
        WRITE PRINT-R
    END-PERFORM.
    CLOSE PRINT-F.`.split('\n');
function lines(first:number,last:number) {
  return code(source.slice(first-1,last).map((line,j)=>String(first+j).padStart(2)+'  '+line).join('\n'),'cobol');
}
const storage = `01  W-VPOINT            PIC 9(10)V9(6).
01  WARNING-MESSAGE.
    05 EQUAL-CNT        PIC 9(05).
    05 FILLER PIC X(13) VALUE "-WAY TIE FOR ".
    05 EQUAL-FROM       PIC 9(03).
    05 FILLER PIC X(09) VALUE "-th PLACE".`;
const extra=`SET-BREAK.
    IF SEAT-CNT = 1 THEN
        MOVE 1 TO EQUAL-FROM
        MOVE 1 TO EQUAL-CNT
    ELSE
        IF S-VPOINT = W-VPOINT THEN
            ADD 1 TO EQUAL-CNT
        ELSE
            MOVE SEAT-CNT TO EQUAL-FROM
            MOVE 1 TO EQUAL-CNT
        END-IF
    END-IF.
    MOVE S-VPOINT TO W-VPOINT.
CHECK-EQUAL.
    IF EOF-SW NOT = 1 THEN
        RETURN SORT-F AT END MOVE 1 TO EOF-SW
        END-RETURN
        IF EOF-SW NOT = 1 AND S-VPOINT = W-VPOINT THEN
            PERFORM UNTIL EOF-SW = 1 OR
                          S-VPOINT NOT = W-VPOINT
                ADD 1 TO EQUAL-CNT
                RETURN SORT-F AT END MOVE 1 TO EOF-SW
                END-RETURN
            END-PERFORM
        ELSE
            MOVE 1 TO EQUAL-CNT
        END-IF
        IF EQUAL-CNT > 1 THEN
            DISPLAY WARNING-MESSAGE
        END-IF
    END-IF.`;
export const edits=languageFigure(11,'changes','表2　プログラムの変更内容',()=>({
  kind:'tables',tables:[{headings:['処置','変更内容'],codeColumns:[1],rows:[
    ['行番号25と26の間に追加',storage],['［e］に追加','PERFORM SET-BREAK'],
    ['［f］に追加','PERFORM CHECK-EQUAL.'],['行番号81の次に追加',extra],
  ]}],alt:'行25～26に作業域、eにSET-BREAK、fにCHECK-EQUAL、行81の後に2段落。'
    +'SET-BREAKで同値の先頭順位と件数を記録し、CHECK-EQUALで未配分の同数順位を数える。',
}));
export const q11Figures=[example,...fileFormats,edits] as const;
const positionChoices=['34と35','50と51','52と53','56と57','58と59'].map(pair=>'行番号'+pair+'の間');
export const q11=createLanguageDefinition(11,'COBOL：比例代表の議席配分','各党の得票と議席定数','abcdef','エウイウエオ',
  '得票と定数から商・当選順位・配分を変える。全六欄はソート、読取り条件、加算と新行初期化、変更箇所という役割が固定で、変動する商の算定と停止条件をいずれも保持する。',(i)=>({
  pages:[
    page(39,[
      p('次のCOBOLプログラムの説明及びプログラムを読んで，設問1，2に答えよ。'),
      p('教材編集版。原冊子の19行は3けたなので999議席の次に1000を保持できない。作業用SEAT-CNTを4けたにし、同点件数は最大50×999件を表せる5けたにした。商は小数第6位まで保持し、同じ商のレコードは入力順に扱う。表1は商の整数部だけを表示する。'),
      p('〔プログラムの説明〕比例代表選挙で得票ファイルを読み、各党の得票数を1，2，3，…で割り、商の大きい順に定数まで議席を配るドント式を用いる。'),
      p('議席定数'+elections[i].seats+'名の場合を表1に示す。この教材では、表1の左から右の党順（A党、B党、C党、D党）を得票ファイルの入力順とする。同じ商では、この順に議席を配る。括弧内は当選の順番を表す。'),
      example.block(i),p('（1）得票ファイルVOTE-Fは順ファイルであり，各政党の得票を一つずつ記録する。'),
      fileFormats[0].block(i),p('政党数は最大50。得票ファイルのデータに誤りはない。'),
      p('（2）議席定数はパラメタで渡す3けたの正整数（1～999）である。'),
    ]),
    page(40,[
      p('（3）PRINT-Fの印字様式は図2のとおりである。見出しは印刷済みで、獲得議席の多い順に、議席を獲得した党を印字する。'),
      fileFormats[1].block(i),p('〔プログラム〕（行番号）'),lines(1,27),
    ]),
    page(41,[lines(28,72)]),
    page(42,[lines(73,81),
      p('設問1　プログラム中の［　］に入れる正しい答えを，解答群の中から選べ。'),
      p('新しく登録する行にある以前の議席数は初期化済みと仮定しない。この副プログラムを再び呼び出す場合も同じである。'),
      p('設問2　最終当選順位の商と次点の商が等しい場合、同じ商の最初の順位nと人数mを「m-WAY TIE FOR n-th PLACE」と表示するようにプログラムを変更する。最後の当選者より前にも同じ商の当選者があるときはその分も数える。'),
    ],[
      bank(1,'a',['ASCENDING KEY S-PARTY-NAME','ASCENDING KEY S-VPOINT','DESCENDING KEY S-PARTY-NAME','DESCENDING KEY S-VPOINT'],'エ','cobol'),
      bank(1,'b',['UNTIL EOF-SW = 1','UNTIL SEAT-CNT >= NUM-SEATS','UNTIL SEAT-CNT > NUM-SEATS OR EOF-SW = 1','UNTIL SEAT-CNT <= NUM-SEATS'],'ウ','cobol'),
      bank(1,'cd',['ADD 1 TO R-SEATS(R-CNT)','ADD 1 TO R-SEATS(WK-I)','MOVE 1 TO R-SEATS(R-CNT)','MOVE 1 TO R-SEATS(WK-I + 1)','MOVE 1 TO R-SEATS(WK-I - 1)'],'イウ','cobol'),
    ],[2,2,2]),
    page(43,[p('表2の［　］に入れる正しい答えを，解答群から選べ。'),edits.block(i)]),
    page(44,[],[{...bank(2,'ef',positionChoices,'エオ'),label:'解答群'}]),
  ],
  explanation:'aは候補商の降順。bは定数を数え終わった時点か入力の終了で止める。cは見つけた党WK-Iの議席に1を足し、dは新規行R-CNTを1で始める。eで1レコードを取り出せた箇所（56～57行）から商の連続を記録し、fで配分終了直後（58～59行）に境界の先を読む。商の分母は999以下なので、異なる商の差は1/999²以上になり、小数6けたで順序と同値を区別できる。',
}),{answerVariation:'fixed'});
