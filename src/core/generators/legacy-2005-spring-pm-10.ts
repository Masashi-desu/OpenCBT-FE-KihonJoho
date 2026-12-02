import { code, list, p, table } from './definition';
import { bank, page, springLanguageFigure, springLanguageQuestion } from './legacy-2005-spring-pm-10-13-support';
const prices=[[100,180,850,1650],[110,190,880,1700],[90,170,800,1500],[120,200,900,1750]];
const examples=[385,285,425,590];
export const routeFigure=springLanguageFigure(10,'railway','図1　引数numとdist_listの関係',()=>({
  alt:'駅0（始発駅）―駅1―駅2―…―駅num−2―駅num−1（終着駅）。駅iと駅i＋1の間はdist_list[i]。',
}));
export const fareFigure=springLanguageFigure(10,'tariff','図2　2駅間の距離と運賃の関係',index=>{
  const [first,second]=prices[index];
  return {first,second,alt:'横軸は距離km、縦軸は運賃円。各段の左端は白丸、右端は黒丸。20kmまでは5kmごとに'+first+'円で計'+4*first+
    '円。100kmまでは10kmごとに'+second+'円を加え、30kmで'+(4*first+second)+'円、40kmで'+(4*first+2*second)+'円、100kmで'+(4*first+8*second)+'円。'};
});
const distances=['idx0','idx0 - 1','idx1','idx1 - 1'].map(v=>'dist_list['+v+']');
const aBank=['+=','='].flatMap(op=>distances.map(x=>'dist '+op+' '+x));
const bBank=['!=','=='].flatMap((op,i)=>['&&','||'].flatMap(join=>['lower_limit','upper_limit'].map(limit=>
  'upper_limit '+op+' 0 '+join+' dist '+(i?'≤':'>')+' (double)'+limit))).map(v=>v.replace('≤','<='));
const partDist=['((double)upper_limit - dist)','(dist - (double)lower_limit)','(double)(upper_limit - lower_limit)','(double)lower_limit','(double)upper_limit','dist'];
const next=['++idx','--idx','idx','idx++','idx--','idx + 1','idx - 1'];
const boundary=['idx0','idx1'].flatMap(idx=>[' - 1','',' + 1'].map(t=>idx+' == term_no'+t));
export const fareAssignment='fare_table[idx0][idx1] = fare_table[idx1][idx0]\n                = calc_fare(dist, cost_list);';
const struct='typedef struct { int max_dist;  /* 上限距離（km） */\n                 int unit_dist; /* 単位距離（km） */\n                 int unit_cost; /* 単位距離ごとの運賃（円） */\n               } COSTUNIT;';
function source(negated:boolean) {
 return ['#include <math.h>','',struct,'','void make_fare_table(int, double *, COSTUNIT *, int **);','int calc_fare(double, COSTUNIT *);','',
   'void make_fare_table(int num, double *dist_list,','                     COSTUNIT *cost_list, int **fare_table) {','    int idx0, idx1;',
   '    double dist;','','    for (idx0 = 0; idx0 < num; idx0++) {','        fare_table[idx0][idx0] = 0;','        dist = 0.0;',
   '        for (idx1 = idx0 + 1; idx1 < num; idx1++) {','            ［a］;','            '+fareAssignment+' /* α */','        }','    }','}','',
   'int calc_fare(double dist, COSTUNIT *cost_list) {','    int fare = 0, idx = 0;','    int lower_limit;  /* 直前の区間の上限距離 */',
   '    int upper_limit;  /* 現在の区間の上限距離 */','','    lower_limit = 0;','    upper_limit = cost_list[0].max_dist;',
   '    while ('+(negated?'!(［b］)':'［b］')+') {','        fare += ceil(［c］','                     / (double)cost_list[idx].unit_dist)',
   '                * cost_list[idx].unit_cost;','        lower_limit = upper_limit;','        upper_limit = cost_list[［d］].max_dist;','    }',
   '    fare += ceil(［e］','                 / (double)cost_list[idx].unit_dist)','            * cost_list[idx].unit_cost;','    return fare;','}'].join('\n');
}
const splitCode=['if (idx0 < term_no && idx1 > term_no)','    fare_table[idx0][idx1] = fare_table[idx1][idx0]',
  '        = calc_fare(dist, cost_list)','            + fare_table[idx0][term_no];','else',
  '    fare_table[idx0][idx1] = fare_table[idx1][idx0]','        = calc_fare(dist, cost_list);','if (［f］)','    dist = 0.0;'].join('\n');
export const q10=springLanguageQuestion(10,'区間運賃表と会社分割時の乗継運賃','運賃単価、計算例の距離と反復条件',
  'abcdeF','設問1 a=エ／b=イ／c=ウ／d=ア／e=イ、設問2=オ',
  '各隣駅の距離を0.25km単位、全線を10,000km以内、算術をbinary64・int32に明示し、単価と設問1の反復条件を切り替える。',
  index=>{
    const rates=prices[index], example=examples[index], limits=[20,100,500,0], units=[5,10,50,100], negated=index%2===1;
    const parts=limits.map((cap,k)=>Math.ceil(Math.max(0,(cap?Math.min(example,cap):example)-(limits[k-1]??0))/units[k])*rates[k]);
    return {pages:[
      page(37,[p('問10　次のCプログラムの説明及びプログラムを読んで，設問1，2に答えよ。'),
        p('関数make_fare_tableは，鉄道路線の始発駅から終着駅までの隣駅間距離から全駅間の運賃表を作る。'),
        table('make_fare_tableの引数',['引数','意味'],[['num','駅数'],['dist_list','隣駅間の距離（km）の配列'],['cost_list','距離運賃体系表（COSTUNITの配列）'],
          ['fare_table','fare_table[m][n]は駅mから駅nの運賃。両添字とも0～num−1で，同駅間は0円。']]),
        routeFigure.block(0),p('関数calc_fareは2駅間の距離dist（km）とcost_listを受け取り，運賃（円）を返す。'),
        p('教材での編集　正の隣駅間距離を0.25 kmの整数倍に限り，全線の距離を10,000 km以下とする。intは32ビット，doubleは2進53ビット精度（binary64）の最近接丸めとする。原冊子で距離の刻み・上限は指定していない。')]),
      page(38,[p('距離を複数の区間に分け，各区間で単位距離に満たない端数を切り上げてから，区間ごとの運賃を合計する。'),
        ...limits.map((limit,i)=>p('区間［'+i+'］　'+(i?(limits[i-1]+' km超'):'始点から')+(limit?'～'+limit+' km以下':'')+
         'は'+units[i]+' kmまでごとに'+rates[i]+'円を加算する。')),fareFigure.block(index)]),
      page(39,[p('例　'+example+' kmの運賃を求める。ceil(X)はXの小数点以下を切り上げる。'),
        list(parts.flatMap((amount,i)=>amount?['区間［'+i+'］は '+rates[i]+' × ceil(（'+(limits[i]?Math.min(limits[i],example):example)+'−'+(limits[i-1]??0)+'）÷'+units[i]+'）＝'+amount+' 円。']:[])),
        p('運賃は'+parts.reduce((sum,n)=>sum+n,0)+'円になる。距離運賃体系表は上限距離の小さい区間から順に格納する。最後の上限0は上限がないことを表す。'),
        table('距離運賃体系表',['区間 cost_list','上限距離 max_dist（km）','単位距離 unit_dist（km）','単位距離ごとの運賃 unit_cost（円）'],limits.map((v,i)=>['［'+i+'］',String(v),String(units[i]),String(rates[i])])),
        code(struct,'c')]),
      page(40,[p('〔プログラム〕'),code(source(negated),'c')]),
      page(41,[p('設問1　プログラム中の空欄に入れる正しい答えを選べ。')],[
        bank(1,'a',aBank,'エ','c'),bank(1,'b',bBank,negated?'ク':'イ','c'),bank(1,'ce',partDist,'ウイ','c'),bank(1,'d',next,'ア','c')]),
      page(42,[p('設問2　鉄道路線の運営会社を始発駅及び終着駅以外の途中駅で2社に分割する。1社だけを利用する場合は従来どおり，乗り継ぐ場合は各社ごとに運賃を求めて合計する。'),
        p('関数make_fare_tableに境となる駅番号term_no（1≦term_no≦num−2）を追加し，αの箇所を次のように変更する。条件の空欄を選べ。'),
        code(splitCode,'c')],[bank(2,'F',boundary,'オ','c')]),
    ],explanation:'隣駅から次の駅へ進むたびに，終点の一つ前の添字で区間長を加算する。有限区間の上限を距離が超える間は，その区間の全幅を料金計算する。現在の上限を下限に移し，添字を先に一つ進めて次の上限を読む。最後は目的距離から下限を引いた分だけ支払う。分割後は終点idx1が境の駅に達してその駅までの運賃を記録した直後に距離を0へ戻す。以後は二つの会社それぞれの運賃を足す。'};
  });
