import { code, p, table } from './definition';
import { bank, numbered, page, springLanguageQuestion } from './legacy-2005-spring-pm-10-13-support';
import { loanProgram } from './legacy-2005-spring-pm-11-program';

const plans=[
  {borrow:'2005-06-01',first:'2005-06-30',day:31,rate:5000,principal:5000000,count:9,inclusive:true},
  {borrow:'2007-12-03',first:'2007-12-31',day:31,rate:4250,principal:4000000,count:6,inclusive:false},
  {borrow:'2008-01-15',first:'2008-01-30',day:30,rate:3600,principal:3200000,count:7,inclusive:true},
  {borrow:'2004-02-02',first:'2004-02-29',day:31,rate:6250,principal:2400000,count:7,inclusive:false},
];
const loops=['CD-KAISU TIMES',...['<','=','>'].map(sign=>'VARYING W-KAISU FROM 1 BY 1 UNTIL W-KAISU '+sign+' CD-KAISU')];
const days=['JDATE2 + JDATE1','JDATE2 - CD-SHOKAI-YMD','JDATE2 - JDATE1','JDATE2 - JDATE1 + 1','JDATE2 - W-HENSAI-YMD'];
const interest=['CD-GANKIN','W-ZANDAKA'].flatMap(principal=>['JDATE2','W-NISSU'].map(d=>principal+' * '+d+' * CD-NENRI / 100 / 365'));
const move=['ADD 1 TO W-HENSAI-DD','ADD 1 TO W-HENSAI-YY','SUBTRACT 1 FROM W-HENSAI-DD','SUBTRACT 1 FROM W-HENSAI-MM'];
const last='CD-HASUU = 0 AND W-KAISU = CD-KAISU', first='CD-HASUU = 1 AND W-KAISU = 1';
const adjusted=[last,first,last+' AND\n   '+first,last+' OR\n   '+first,'W-AMARI NOT = 0 OR\n   '+last+' OR\n   '+first].map(condition=>'IF '+condition+' THEN');
function example(plan:typeof plans[number],early:boolean){
  const rows:string[][]=[],format=(n:number)=>n.toLocaleString('ja-JP'), regular=Math.ceil(plan.principal/plan.count);
  let balance=plan.principal,totalDays=0,totalInterest=0,previous=Date.parse(plan.borrow+'T00:00:00Z');
  const firstDue=new Date(plan.first+'T00:00:00Z');
  for(let k=0;k<plan.count;k++){
    const month=firstDue.getUTCMonth()+k, year=firstDue.getUTCFullYear();
    const end=new Date(Date.UTC(year,month+1,0)).getUTCDate();
    const due=k===0?firstDue:new Date(Date.UTC(year,month,Math.min(end,plan.day)));
    const n=(due.getTime()-previous)/86400000+(k===0&&plan.inclusive?1:0);
    const pay=k===(early?0:plan.count-1)?plan.principal-regular*(plan.count-1):regular;
    const fee=Number(BigInt(balance)*BigInt(plan.rate)*BigInt(n)/36500000n);
    balance-=pay; totalDays+=n;totalInterest+=fee;
    rows.push([String(k+1),due.toISOString().slice(0,10).replaceAll('-','/'),String(n),format(pay),format(fee),format(pay+fee),format(balance)]);
    previous=due.getTime();
  }
  rows.push(['合計','',String(totalDays),format(plan.principal),format(totalInterest),format(plan.principal+totalInterest),'']);
  return table('ローン返済計画書の出力例（'+(early?'初回':'最終回')+'調整）',['回数','返済日','日数','元金部分','利息部分','返済額','残高'],rows);
}
function fragment(start:number,end:number){
  return numbered('cobol',start,loanProgram.slice(start-1,end).join('\n'));
}
export const q11=springLanguageQuestion(11,'元金均等方式の月払返済計画書','借入条件・初回の利息起算日',
  'abcdeF','設問1 a=エ／b=エ／c=ウ／d=エ／e=ウ、設問2=エ',
  '金額・端数・日付に範囲を追加して原印字けたに収め、生成問題では借入条件と初回の起算日を変える。',
  index=>{
    const plan=plans[index];
    const header='借入日＝'+plan.borrow.replaceAll('-','/')+'　毎月返済日＝'+plan.day+'　年利＝'+
      (plan.rate/1000).toFixed(3)+'％　ローン元金＝'+plan.principal.toLocaleString('ja-JP')+'円';
    return {pages:[
      page(43,[p('問11　次のCOBOLプログラムの説明及びプログラムを読んで，設問1，2に答えよ。'),
        p('ローン条件情報COND-Rから，返済回数指定の月払元金均等方式でローン返済計画書を出力するサブプログラムである。毎月の元金は返済回数による均等額とし，利息は未返済の元金残高に応じて求める。'),
        table('ローン条件情報COND-Rのレコード様式',['ローン借入日','年利','毎月返済日','初回返済日','ローン元金','返済回数'],[['8けた','5けた','2けた','8けた','11けた','3けた']]),
        p('日付は西暦4けた，月2けた，日2けたの順である。2005年7月1日は20050701と表す。毎月返済日は1～31で，当日に対応する日がない月は月末に返済する。年利は％を単位とし，整数2けた・小数3けたで，5.0％は05000と表す。返済回数は1～420とし，入力データに誤りはない。'),
        p('教材での編集　元金は1～100,000,000円，年利は0～20.000％とし，切上げた均等額を最後の1回以外に充てても，端数調整する回の元金が1円以上残る条件とする。初回も指定の月日又はその月末とし，初回の計息日数は1～31日。全返済日・借入日は1601～9999年の有効な日付に収まる。'),
        p('見出し2行は印字済みとする。'+header),example(plan,false)]),
      page(44,[p('毎月の元金は元金÷回数を円未満切上げとし，端数調整分は元金−毎月元金×（回数−1）で求める。毎月の利息は，返済前の元金残高×（年利÷100）×日数÷365の端数切捨てである。'),
        p('初回は'+(plan.inclusive?'借入日':'借入日の翌日')+'から初回返済日までの両端を含む。2回目以降は前回返済日の翌日から当月返済日までの両端を含む。'),
        p('INTEGER-OF-DATEは8けたのグレゴリオ暦の日付を，1601年1月1日を1とする通算日に変換する。CALL "DATECHK" USING 日付 結果 は日付が正しければ0，存在しない日なら1を結果に返す。'),
        p('〔プログラム〕'),fragment(1,14)]),
      page(45,[fragment(15,66)]),page(46,[fragment(67,117)]),
      page(47,[fragment(118,128),p('設問1　プログラム中の空欄に入れる正しい答えを選べ。')],
        [bank(1,'a',loops,'エ','cobol'),bank(1,'bc',days,plan.inclusive?'エウ':'ウウ','cobol'),bank(1,'d',interest,'エ','cobol')]),
      page(48,[p('設問2　最終回に行っている端数調整を，パラメタによって初回にも行えるようにする。50行と51行の間に次の項目を追加する。値1は初回調整，0は最終回調整を表す。'),
        code('03 CD-HASUU            PIC 9.','cobol'),p('86行をどのように変更するか。初回調整の例を示す。'+header),example(plan,true)],
        [bank(1,'e',move,'ウ','cobol')],0),
      page(49,[],[bank(2,'F',adjusted,'エ','cobol')]),
    ],explanation:'W-KAISUを1から返済回数まで増やし，各回で元金残高と当月日数から利息を求める。初回は'+(plan.inclusive?'借入日も利息の対象なので通算日の差に1を足す。':'借入日の翌日が起算日なので通算日の差を用いる。')+
      '以後は前回返済日を重複して数えず，通算日の差でよい。月末を過ぎる日の候補は，有効な日付になるまで日だけを1ずつ減らす。調整方法が0で最終回，又は調整方法が1で初回のときに端数元金を使い，他の回は均等元金を使う。'};
  });
