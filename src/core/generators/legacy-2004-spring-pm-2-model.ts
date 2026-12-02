import type { BookletFigureDefinition } from '../booklet-figure-extension-contract';

export const recoveryCases = [
  { initial: [1000, 1500, 3000, 2000, 500], changes: [100, 500, 200, 500, 300, 100], beforeCheckpoint: false },
  { initial: [1200, 1800, 2300, 1600, 900], changes: [200, 400, 300, 600, 200, 300], beforeCheckpoint: true },
  { initial: [1600, 2200, 1800, 2100, 800], changes: [300, 600, 400, 700, 500, 200], beforeCheckpoint: false },
  { initial: [1400, 2000, 2600, 1700, 700], changes: [200, 300, 500, 400, 300, 200], beforeCheckpoint: true },
] as const;

export function transactionBars(index: number) {
  const { changes: [a1, b, c, a3, d, e], beforeCheckpoint } = recoveryCases[index];
  return [
    { id: 'TR1', start: 0.2, end: 2.1, committed: true, operations: [{ time: 1.1, label: 'A＋' + a1 }] },
    { id: 'TR2', start: 5.9, end: 10, committed: false, operations: [{ time: 7, label: 'B＋' + b }, { time: 8.4, label: 'C＋' + c }] },
    { id: 'TR3', start: 2.8, end: 6.8, committed: true, operations: [{ time: beforeCheckpoint ? 3.3 : 5, label: 'A−' + a3 }, { time: 6.1, label: 'D＋' + d }] },
    { id: 'TR4', start: 7.1, end: 9.2, committed: true, operations: [{ time: 8.5, label: 'E−' + e }] },
  ];
}

export const transactionFigure: BookletFigureDefinition = {
  profile: 'legacy-2004-spring-pm-2-transactions', domain: [[0, 3]], validate() {},
  alt([index]) {
    const period = (time: number) => time < 4 ? 'チェックポイント前' : 'チェックポイント後';
    return transactionBars(index).map(row =>
      row.id + 'は' + period(row.start) + 'に開始。' +
      row.operations.map(op => period(op.time) + 'に' + op.label).join('，') + '。' +
      (row.committed ? period(row.end) + 'にコミット。' : '障害発生時に実行中。')).join('');
  },
};
