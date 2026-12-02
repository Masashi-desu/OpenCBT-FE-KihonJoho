import { field, p, table, variableNotes, type GenerationDefinition } from './definition';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';

const searchCases = [
  { task: '存在しないキーを1回探索する。', reason: '区間を半分ずつ狭める2分探索は対数回、先頭から最後まで調べる線形探索はn回、ハッシュ探索は一定回で終わる。',
    rows: [['log₂ n','n','1'], ['n log₂ n','n²','1'], ['n²','1','n'], ['n log₂ n','n','log₂ n']], answer: 0 },
  { task: '存在しないキーをn回探索する。全体の所要時間を選ぶ。',
    reason: '各回がそれぞれ対数、線形、定数時間であり、その処理をn回行うので全体はn log₂ n、n²、nとなる。',
    rows: [['log₂ n','n','1'], ['n log₂ n','n²','n'], ['n²','1','n'], ['n log₂ n','n','log₂ n']], answer: 1 },
  { task: '配列の中央にあるデータを1回探索する。2分探索は最初にその中央を調べる。',
    reason: '2分探索は最初の比較で見つける。線形探索は中央までの件数がnに比例し、ハッシュ探索は一定回で終わる。',
    rows: [['log₂ n','n','1'], ['n log₂ n','n²','1'], ['1','n','1'], ['n log₂ n','n','log₂ n']], answer: 2 },
  { task: '配列の先頭にあるデータを1回探索する。2分探索は中央から探索を始める。',
    reason: '2分探索は中央から左を半分ずつ狭める。線形探索は先頭の1回で見つけ、ハッシュ探索も一定回で終わる。',
    rows: [['log₂ n','n','1'], ['n log₂ n','n²','1'], ['n²','1','n'], ['log₂ n','1','1']], answer: 3 },
];

export function reviewedSearchOrders(source: string): GenerationDefinition {
  return { source, title: '探索方法と実行時間のオーダ', sourceAnswer: 'ア', reference: [0], version: '3.7.0',
    fields: [field('探すキーの位置と回数', 0, searchCases.length - 1)],
    notes: variableNotes + ' 二分・線形・ハッシュの3列を比較する原表を維持。定数倍で抑える上界に加え、教材の条件で最も小さい増加率を選ぶ。',
    build(values) {
      const row = searchCases[selectCase(values, searchCases.length)];
      return { prompt: [p('探索方法とその実行時間のオーダの正しい組合せはどれか。データ数をnとし、ハッシュ値が衝突する確率は無視できるほど小さいとする。例えば時間の上界がn²のオーダであるとは、十分大きなnについて定数cを用いて時間をc n²で抑えられることをいう。'),
        p('教材で補った条件：候補の上界のうち、実際の時間と同じ増加率を選ぶ。配列は整列済み、ハッシュ表は構築済みとし、前処理を除いて探索に掛かる時間を比べる。線形探索は先頭から順に比較する。ハッシュ値は定数時間で計算でき、負荷率を一定に保ち、この探索中には衝突しない。' + row.task)],
        choices: row.rows.map(values => [table('探索時間の組合せ', ['2分探索','線形探索','ハッシュ探索'], [values])]),
        correctIndex: row.answer, explanation: row.reason };
    },
  };
}
