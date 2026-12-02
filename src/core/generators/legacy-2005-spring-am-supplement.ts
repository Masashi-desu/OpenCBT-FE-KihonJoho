import { field, figure, p, strings, variableNotes, type GenerationDefinition } from './definition';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';
import type { BookletFigureDefinition } from '../booklet-figure-extension-contract';
export { legacy2005SpringAm37Definition, legacy2005SpringAm38Definition, legacy2005SpringAm64Definition, legacy2005SpringAm68Definition } from './legacy-2005-spring-am-supplement-knowledge';

export const structureProfile = 'legacy-2005-spring-am-34-availability';
export const profitProfile = 'legacy-2005-spring-am-72-profit';
const structureDescriptions = [
  '2台のXを並列に接続する。',
  '2台のXの並列群を二つ用意し、それらも並列に接続する。',
  '2台のXを直列につないだ枝を二つ用意し、それらを並列に接続する。',
  '2台のXを並列につないだ部分を二つ用意し、それらを直列に接続する。',
];
// A社とB社の固定費、両社に共通の損益分岐点売上高。
export const profitInputs = [[70,30,100],[30,70,100],[60,40,100],[40,80,100]] as const;
const profitDescription = (i: number) => {
  const [a,b,be]=profitInputs[i];
  return '左にA社、右にB社。各図の横軸は売上高、縦軸は収益・費用。原点から伸びる売上線と、A社では固定費' + a +
    '、B社では固定費' + b + 'から伸びる費用線が、それぞれ売上高' + be + 'の点で交わる。';
};
export const spring2005SupplementFigures: readonly BookletFigureDefinition[] = [
  { profile: structureProfile, domain: [[0,3]], validate: values => { selectCase(values,4); }, alt: values => structureDescriptions[selectCase(values,4)] },
  { profile: profitProfile, domain: [[0,3]], validate: values => { selectCase(values,4); }, alt: values => profitDescription(selectCase(values,4)) },
];

// 順に、並列2台、並列4台、直列2台の2枝を並列、並列2台の2群を直列。
const expressions = ['1−(1−A)²','1−(1−A)⁴','1−(1−A²)²','(1−(1−A)²)²'];
export const legacy2005SpringAm34Definition: GenerationDefinition = {
  source: '2005h17h-fe-am-34', title: '稼働率の式に対応する装置の構成図', sourceAnswer: 'エ', reference: [0], version: '3.7.0',
  fields: [field('システム全体の稼働率の式',0,3)], notes: variableNotes + ' 原問の四つの図と同一の装置X・稼働率Aを保持し、選ぶ対象の式を変える。独立性を教材の条件として明示する。',
  build(values) {
    const selected = [3,0,2,1][selectCase(values,4)];
    return { prompt: [
      p('システム全体の稼働率が' + expressions[selected] + 'で表される構成図はどれか。Xは稼働率Aの装置である。並列部分はどれか1台、直列部分は両方の装置が稼働しているときに動作する。'),
      p('教材で補った条件：各装置が同一時点で稼働しているかどうかは互いに独立である。式は個別のAだけでなく、0＜A＜1のすべてで比較する。')],
      choices: structureDescriptions.map((alt,index) => [{ ...figure(structureProfile,[index],'装置の接続',alt),captionPresentation:'accessible' as const }]),
      correctIndex: selected,
      explanation: structureDescriptions[selected] + '並列は全台が停止する確率の補数をとり、直列は構成部分の稼働率を掛ける。対応する式は' + expressions[selected] + 'である。' };
  },
};
export const legacy2005SpringAm72Definition: GenerationDefinition = {
  source: '2005h17h-fe-am-72', title: '損益分岐点のグラフから単位変動費と利益を比較する', sourceAnswer: 'イ', reference: [0], version: '3.7.0',
  fields: [field('A社・B社の費用線の切片',0,3)], notes: variableNotes + ' 二社の売上線・費用線と損益分岐点を保持し、固定費と費用線の勾配を変える。単位変動費に換算するため単価が両社で等しく一定であると補う。',
  build(values) {
    const i=selectCase(values,4), [a,b,point]=profitInputs[i], greaterA = a > b;
    const first = greaterA ? '両社の売上高が同じだけ増加すると、固定費の少ないB社はA社より利益の増加額が大きい。' :
      '両社の売上高が同じだけ増加すると、固定費の大きいB社はA社より利益の増加額が大きい。';
    return { prompt: [
      p('図はA社とB社の損益分岐点を示している。両社の損益分析に関する記述のうち、適切なものはどれか。'),
      p('教材で補った条件：両社とも単一の製品を同じ一定の販売単価で販売する。利益の大小は同一の売上高で比べる。'),
      { ...figure(profitProfile,[i],'A社・B社の損益分岐点図',profitDescription(i)),captionPresentation:'accessible' as const },
    ], choices: strings([first,'A社では製品1個当たりの変動費が少ないので、損益分岐点を超えた売上高ではB社より利益が大きくなる。',
      '両社の損益分岐点は同じなので、同じ利益を生み出す売上高は必ず同じである。',
      '両社は損益分岐点が同じであるから、どの売上高でも損益は同じである。']),
    correctIndex: greaterA ? 1 : 0, explanation: '売上高' + point + 'で費用も' + point + 'になる。固定費を引くと変動費率はA社が' +
      ((point-a)/point) + '、B社が' + ((point-b)/point) + 'である。同じ販売単価を掛けると1個当たり変動費は' +
      (greaterA ? 'A社' : 'B社') + 'の方が小さい。その会社では分岐点を超えた後、売上高の増加1単位当たりの利益も大きい。' };
  },
};
