import { p, strings } from './definition';
import { answers, define, single } from './legacy-2006-spring-pm-01-05-shared';
import { draw } from './legacy-2006-spring-pm-01-05-figures';
import { networkConditions, type NetworkCase } from './legacy-2006-spring-pm-3-model';

const rates = ['0.648', '0.72', '0.8', '0.81', '0.882', '0.9'];
const placements = ['（1）だけ', '（2）だけ', '（3）だけ', '（1）又は（2）', '（1）又は（3）', '（2）又は（3）'];
const subsets = [[1], [2], [3], [1,2], [1,3], [2,3]];
type State = { speed: number; weight: number };
const line = (speed: number, up: number): State[] => [{ speed:0, weight:(10-up)/10 },{ speed, weight:up/10 }];
const exact = (rate: number) => Math.round(rate*10000)/10000;
function parallel(states: State[], extra: State[]) {
  return states.flatMap(a => extra.map(b => ({speed:a.speed+b.speed,weight:a.weight*b.weight})));
}
function route(spec: NetworkCase, placement: number) {
  let ab=line(spec.ab,9), bc=parallel(line(spec.slow,spec.slowUp),line(spec.fast,spec.fastUp));
  const addition=line(spec.added,9);
  if(placement===1) ab=parallel(ab,addition);
  if(placement===2) bc=parallel(bc,addition);
  const through=ab.flatMap(a => bc.map(b => ({speed:Math.min(a.speed,b.speed),weight:a.weight*b.weight})));
  const network=placement===3 ? parallel(through,addition) : through;
  const available=spec.thresholds.map(required => exact(network.filter(state=>state.speed>=required).reduce((sum,state)=>sum+state.weight,0)));
  return { available, maximum: Math.max(...network.map(state=>state.speed)) };
}
export const spring2006Pm3 = define(3, '通信ネットワークの稼働率と回線の追加',
  '設問1 a=オ／b=イ、設問2 c=カ／d=ウ', '回線の速度・稼働率と業務の必要帯域',
  '回線相互の独立を教材の計算条件として補う。回線の速度、稼働率と通常・週末・月末の必要帯域を変更し、設問の両方の図・正答・解説を連動する。',
  '元の直列区間と並列区間及び直結の各案、数値と案番号の解答群、3時期で同時に向上させる条件を保持する。',
  index => {
    const plan=networkConditions[index], [normal, weekend, month]=plan.thresholds;
    const base=route(plan,0), methods=[1,2,3].map(method=>route(plan,method));
    const improve=methods.flatMap((result,i)=>result.available.every((v,j)=>v>base.available[j])?[i+1]:[]);
    const faster=improve.filter(i=>methods[i-1].maximum>base.maximum);
    const indices=[rates.indexOf(String(base.available[0])),rates.indexOf(String(base.available[1])),
      ...[improve,faster].map(selected=>subsets.findIndex(subset=>subset.join()===selected.join()))];
    if(indices.includes(-1)) throw Error('NETWORK_ANSWER_OPTIONS');
    return { prompt: [
      p('問3　通信ネットワークの信頼性に関する次の記述を読んで，設問1，2に答えよ。'),
      p('拠点A，B，Cを図1の3回線で接続し，AとCの業務通信だけに使用する。週末には'+weekend+' Mbps，月末には'+month+' Mbps，それ以外の通常時には'+normal+' Mbpsを確保する必要がある。'),
      p('拠点間の並列回線の通信速度は，稼働している回線の速度の和とする。1本に障害が生じても残りの回線は使用できる。回線切替え時の遅延は無視する。'),
      p('教材での編集　各回線の稼働・停止は，設問2で加える回線も含めて互いに独立と仮定する。この独立性は原冊子の明示事項に含まれていない。'),
      draw('network-initial',index,'図1　拠点A，B，C間のネットワーク接続状況'),
      p('設問1　AとCの間で通常時に必要な速度を確保できるネットワークの稼働率は［a］，週末に必要な速度を確保できる稼働率は［b］である。解答群から選べ。'),
      p('設問2　稼働率0.9，通信速度'+plan.added+' Mbpsの回線を1本追加する。通常時・週末・月末のすべての稼働率を高めたい。この条件を満たす方法は［c］である。さらに，障害のないときの最大通信速度も高める方法は［d］である。図2の各案を比較して選べ。'),
      draw('network-additions',index,'図2　回線の3通りの追加方法'),
    ], ...answers([strings(rates),strings(placements)],[
      single('a','設問1 a',0,indices[0]),single('b','設問1 b',0,indices[1]),
      single('c','設問2 c',1,indices[2]),single('d','設問2 d',1,indices[3])]),
    explanation: 'Bを経由する経路の帯域は，A―Bの帯域とB―Cの並列合計の小さい方である。各回線の状態は独立なので，各状態の確率は個々の確率の積で求める。必要な速度を満たす状態を合計すると，追加前の稼働率は通常・週末・月末の順に'+base.available.join('，')+'である。' +
      methods.map((m,i)=>'案'+(i+1)+'の各稼働率は'+m.available.join('，')+'，無障害時は'+m.maximum+' Mbps。').join('') +
      '追加前の最大'+base.maximum+' Mbpsと比べると，全時期の改善は'+placements[indices[2]]+'，最大帯域も増すのは'+placements[indices[3]]+'である。' };
  });
