export const networkConditions = [
  { ab:100, slow:40, fast:80, added:40, slowUp:9, fastUp:8, thresholds:[40,50,100] },
  { ab:130, slow:40, fast:80, added:40, slowUp:9, fastUp:8, thresholds:[50,90,100] },
  { ab:100, slow:40, fast:80, added:80, slowUp:8, fastUp:9, thresholds:[40,80,100] },
  { ab:140, slow:50, fast:70, added:50, slowUp:8, fastUp:9, thresholds:[50,65,100] },
] as const;
export type NetworkCase = typeof networkConditions[number];
export function networkDescription(input: NetworkCase, added: boolean) {
  const { ab, slow, fast, slowUp, fastUp } = input;
  const base = 'A―Bの回線は'+ab+' Mbps・稼働率0.9。B―Cは並列の2本で，'+
    slow+' Mbps・'+slowUp/10+'と'+fast+' Mbps・'+fastUp/10+'。';
  return base + (added ? '破線の追加回線は'+input.added+' Mbps・稼働率0.9。（1）A―B，（2）B―C，（3）A―Cを直結。' : '');
}
