export const patterns = [
  ['######','#     ','#     ','#     ','###   ','#     ','#     ','#     '],
  ['+++++','+    ','+    ','++++ ','+    ','+++++','+    '],
  ['*****','*   *','*    ','*  **','*   *','*****'],
  ['####','   #','   #','   #','#  #','####'],
] as const;
export const directions = ['90度右回転','90度左回転','上下反転','左右反転'] as const;
export function patternPanels(input:number) {
  const pattern=patterns[input], columns=pattern[0].length, rows=pattern.length;
  const right=Array.from({length:columns},(_,i)=>Array.from({length:rows},(_,j)=>pattern[rows-j-1][i]).join(''));
  const left=Array.from({length:columns},(_,i)=>Array.from({length:rows},(_,j)=>pattern[j][columns-i-1]).join(''));
  const up=Array.from(pattern).reverse(), horizontal=pattern.map(row=>[...row].reverse().join(''));
  return [[...pattern],right,left,up,horizontal];
}
