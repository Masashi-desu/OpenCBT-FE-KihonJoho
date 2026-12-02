import { field, figure, p, strings, variableNotes, type GenerationDefinition } from './definition';
import type { BookletFigureDefinition } from '../booklet-figure-extension-contract';
import { drawing as trendChart } from './legacy-2007-autumn-am-27-53-figures';
import { reviewedSearchOrders } from './legacy-2005-autumn-am-reviewed-search';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';
export { legacy2004SpringAm23Definition, legacy2004SpringAm25Definition, legacy2004SpringAm46Definition,
  legacy2004SpringAm49Definition, legacy2004SpringAm55Definition, legacy2004SpringAm73Definition } from './legacy-2004-spring-am-supplement-knowledge';

export const legacy2004SpringAm11Definition = reviewedSearchOrders('2004h16h-fe-am-11');
export const routerProfile = 'legacy-2004-spring-am-39-routers';
const connection = 'クライアントはLAN1、サーバはLAN3に接続。ルータ1がLAN1とLAN3、ルータ2がLAN1とLAN2、ルータ3がLAN2とLAN3を結ぶ。';
export const spring2004RouterFigure: BookletFigureDefinition = { profile: routerProfile, domain: [[0,0]],
  validate: values => { selectCase(values,1); }, alt: values => { selectCase(values,1); return connection; } };
const failures = [1,2,3,4];
export const legacy2004SpringAm39Definition: GenerationDefinition = {
  source: '2004h16h-fe-am-39', title: '迂回経路をもつルータ3台のLAN設備の稼働率',
  sourceAnswer: 'イ', reference: [0], version: '3.7.0', fields: [field('各ルータの故障率',0,3)],
  notes: variableNotes + ' 原図のLAN・ルータ・端末を維持し、無瞬断切替と他の設備の故障を除く前提に独立性を明記。3台の故障率を変え、数値択の順と精度を保つ。',
  build(values) {
    const down=failures[selectCase(values,4)], up=10-down;
    const counts=[up**3,1000-down*(100-up**2),1000-10*down**2,1000];
    const options=counts.map(n=>(n/1000).toFixed(3));
    return { prompt: [p('LAN1のクライアントはLAN3のサーバを利用する。通常はルータ1を経由し、故障時はルータ2とルータ3を経由する。各ルータの故障率を' + (down/10) +
      'とすると、LAN1とLAN3をつなぐ設備の稼働率は幾らか。故障時の切替えに時間はかからず、ルータ以外の設備の故障は考えない。'),
      p('教材で補った条件：故障率は観測時点で停止している確率を指し、3台の稼働・停止は同一時点で相互に独立とする。'),
      { ...figure(routerProfile,[0],'クライアントとサーバを結ぶLAN設備',connection),captionPresentation:'accessible' as const }],
      choices: strings(options), correctIndex:1, explanation:'直接経路が使えないときは、ルータ2・3が両方稼働している必要がある。直接経路が通る確率' + up/10 +
        'に、直接経路が停止し両方の迂回ルータが稼働する確率' + down/10 + '×' + up/10 + '²を加えると' + options[1] + 'になる。' };
  },
};
const chartCases = [
  ['未消化の試験と未解決のバグが残り、解決に時間のかかる不具合でその後のテストが進んでいない可能性がある。',
    '新たに多くのバグを摘出したため、この期間のテスト項目の消化実績が上がらなくなった。',
    '新たなバグの摘出が止まり、テストは収束に向かっている。',
    '新たに摘出したバグ数と消化したテスト項目数とが同数で、未解決バグの処理が滞っている。'],
  ['同じ未解決不具合で、この期間中のすべてのテストの消化が止まっている。','新たなバグが多く摘出され、テスト項目の消化も止まっている。',
    '新しいバグの摘出が止まり、未消化と未解決がともに減るのでテストは収束に向かっている。','正の摘出件数と消化件数が同じで未解決件数が横ばいである。'],
  ['新たなバグの摘出が止まったまま、テスト項目を消化し続けている。','新たなバグが多く摘出され、未消化項目数が減らなくなっている。',
    '新しいバグの摘出が止まり、テストは収束した。','新たな摘出と消化が同じ正の件数で、未解決件数は横ばいである。'],
  ['一つの未解決バグでテスト項目の消化が止まっている。','新たなバグが多く摘出され、未消化項目が減らなくなった。',
    'バグ摘出累計が変わらないまま、テストは収束した。','バグを新たに摘出しながら未消化項目は減り、右端では未解決バグも残っていない。'],
];
const chartAnswers=[0,2,1,3];
const chartReasons=[
  '右端では未消化項目と未解決件数が正で、3系列の増減は0である。期間内に多数の新規摘出、正の消化、収束は見られないため、解決待ちで止まった可能性が残る。図だけから実際の停止原因は断定できない。',
  '右端でバグの摘出累計は増えず、未消化と未解決は減少する。進捗は止まっておらず、収束へ向かっている。',
  '右端では累計摘出数と未解決件数は増えるが、未消化項目数は横ばいである。新規摘出が続く間の消化停滞が読み取れる。',
  '右端で摘出累計は増加する一方、未消化項目は減り、未解決件数は0である。新規摘出と消化の同時進行が読み取れる。',
];
export const legacy2004SpringAm53Definition: GenerationDefinition = {
  source: '2004h16h-fe-am-53', title: 'バグ管理図の終盤の推移から考えられる状況', sourceAnswer:'ア',
  reference:[0],version:'3.7.0',fields:[field('右端における三つの系列の推移',0,3)],
  notes:variableNotes+' 時間軸と左右の縦軸、未消化・累計摘出・未解決の3系列を維持する。原因を断定せず、観察する期間と「収束」・「同数」の意味を教材で定義する。',
  build(values) {
    const i=selectCase(values,4);
    return {prompt:[p('バグ管理図の右端の期間で、図のような推移が観測された。この区間に想定できる状況として適切なものはどれか。'),
      p('教材で補った条件：この期間にテスト項目の追加・除外はない。未消化項目はテストを実施した分だけ減る。バグの検出（摘出）数は累計である。四つの説明はいずれも図の右端の期間内について読み、以前の摘出をこの区間の件数に含めない。「収束」は未消化項目と未解決バグが0へ向かうこと、「新規摘出と消化が同数」は両方に正の実績がある場合を指す。'),
      trendChart('control-chart',i)],choices:strings(chartCases[i]),correctIndex:chartAnswers[i],explanation:chartReasons[i]};
  },
};
