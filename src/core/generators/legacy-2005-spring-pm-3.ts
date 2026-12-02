import { p, strings } from './definition';
import { answers, define, equation, single } from './legacy-2005-spring-pm-01-05-shared';
import { draw } from './legacy-2005-spring-pm-01-05-figures';

const plans = [
  { web:1, ap:2, rate:0.9 }, { web:2, ap:1, rate:0.8 },
  { web:1, ap:2, rate:0.75 }, { web:2, ap:1, rate:0.85 },
];
const rankings = ['A＞D＞W','A＞W＞D','D＞A＞W','D＞W＞A','W＞A＞D','W＞D＞A'];
function pairBank(tier: string) {
  const t = String.raw`\frac{F_${tier}}{F_${tier}+R_${tier}}`;
  const formulas = [String.raw`\left(1-${t}\right)^2`, String.raw`\left(${t}\right)^2`,
    String.raw`1-\left(1-${t}\right)^2`, t];
  const q = 'F'+tier+'／（F'+tier+'＋R'+tier+'）';
  const readings = ['（1−'+q+'）²','（'+q+'）²','1−（1−'+q+'）²',q];
  return formulas.map((tex,i)=>[equation(tex,readings[i])]);
}
const allTiers = [
  [equation(String.raw`\frac{U_W+U_A+U_D}{3}`,'（UW＋UA＋UD）／3')],
  [equation(String.raw`1-(1-U_W)(1-U_A)(1-U_D)`,'1−（1−UW）（1−UA）（1−UD）')],
  [equation(String.raw`U_W\times U_A\times U_D`,'UW×UA×UD')],
  [p('UW，UA，UD の最小値')],
];
function twoOrThree(count: number, required: number, q: number) {
  if(required===1) return 1-(1-q)**count;
  return count===2 ? q*q : q*q*q + 3*q*q*(1-q);
}
export const spring2005Pm3 = define(3,'3階層オンラインシステムの稼働率',
  '設問1 a=ウ／b=イ／c=ウ、設問2=ア','同時に必要な台数と各サーバの稼働率',
  '追加するサーバを含めた稼働状態の相互独立を補足し、WebとAPで必要な台数及び数値例を切り替える。',
  '2台・2台・1台の構成と要求及び応答の順序、4欄、故障間隔・修理時間で表す式と増設先の順位を保持する。',
  index=>{
    const {web,ap,rate}=plans[index];
    const results = ['W','A','D'].map(tier=>({
      tier, value:twoOrThree(tier==='W'?3:2,web,rate) * twoOrThree(tier==='A'?3:2,ap,rate)
        * (tier==='D'?1-(1-rate)**2:rate),
    }));
    const ranking=[...results].sort((x,y)=>y.value-x.value).map(x=>x.tier).join('＞');
    return {prompt:[
      p('問3　オンラインシステムに関する次の記述を読んで，設問1，2に答えよ。'),
      p('このシステムはWeb，アプリケーション（AP），データベース（DB）の3階層で構成する。現在，Webは同一機種2台，APも同一機種2台，DBは1台である。各サブシステムはアクセス数の増加に応じてサーバを追加できる。'),
      draw('three-tiers',0,'図　オンラインシステムの現在のシステム構成'),
      p('正しい要求はWeb→AP→DBの順に処理し，応答はDB→AP→Webの順に生成して利用者に返す。1件の要求を処理するため，Webでは少なくとも'+web+'台，APでは少なくとも'+ap+'台，DBでは少なくとも1台が同時に稼働していなければならない。'),
      p('教材での編集　増設分を含む各サーバの稼働状態は，層内でも層をまたいでも相互に独立とする。原冊子にこの仮定の明記はない。'),
      p('設問1　単体の平均故障間隔（MTBF）をWeb，AP，DBの順にFW，FA，FD，平均修理時間（MTTR）をRW，RA，RDとする。Webの稼働率は［a］，APの稼働率は［b］である。各層の稼働率をそれぞれUW，UA，UDとすると，システム全体の稼働率は［c］である。'),
      p('設問2　すべてのサーバの稼働率は等しく'+rate+'である。同じ稼働率のサーバ1台をいずれか一つの層に並列に追加する。Web，AP，DBに追加した場合のシステム全体の稼働率を順にW，A，Dとすると，その大小関係はどれか。'),
    ],...answers([pairBank('W'),pairBank('A'),allTiers,strings(rankings)],[
      single('a','設問1 a',0,web===1?2:1),single('b','設問1 b',1,ap===1?2:1),
      single('c','設問1 c',2,2),single('ranking','設問2',3,rankings.indexOf(ranking)),
    ]),explanation:'各台の稼働率をq＝F／（F＋R）とする。2台のうち1台以上が必要なら，両方が停止する確率を1から引いて1−（1−q）²となる。2台とも必要ならq²である。各層は独立し，三つとも必要なので全体の稼働率はそれらの積となる。増設で3台中2台以上を用いる場合は，3q²（1−q）＋q³である。'+
      results.map(x=>x.tier+'＝'+String(Number(x.value.toFixed(12)))).join('，')+'となり，順序は'+ranking+'となる。'};
  });
