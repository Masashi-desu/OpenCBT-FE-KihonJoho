const inputs = [
  { size:1024, end:-1, lengths:[1500,800,2500], chains:[[1,2],[5],[4,6,7]] },
  { size:512, end:-2, lengths:[900,300,1510], chains:[[2,3],[1],[4,7,8]] },
  { size:2048, end:-3, lengths:[2800,1700,5000], chains:[[2,6],[3],[1,4,7]] },
  { size:4096, end:-4, lengths:[7400,3999,10600], chains:[[1,3],[2],[4,5,8]] },
] as const;
export function clusterExample(i: number) {
  const input=inputs[i], fat=Array<number>(8).fill(0);
  input.chains.forEach(chain=>chain.forEach((entry,idx)=>{fat[entry-1]=chain[idx+1]??input.end;}));
  return {...input, fat};
}
export function clusterDescription(i: number) {
  const e=clusterExample(i);
  return 'FCTの第1・3・4項目はAAA、BBB、CCC。各ファイルの大きさは'+
    e.lengths.join('、')+'バイト、先頭クラスタは'+e.chains.map(c=>c[0]).join('、')+
    '。行2と5は未使用。FATの添字1～8の値は'+e.fat.join('、')+'。';
}
