import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';
import { reviewedSearchOrders } from './legacy-2005-autumn-am-reviewed-search';

export const legacy2005AutumnAm11Definition = reviewedSearchOrders('2005h17a-fe-am-11');
const programs = [[20,5],[16,4],[24,6],[30,5]] as const;
export const legacy2005AutumnAm17Definition: GenerationDefinition = {
  source: '2005h17a-fe-am-17', title: 'パイプラインの命令完了サイクル', sourceAnswer: 'ウ', reference: [0], version: '3.7.0',
  fields: [field('命令数と段数', 0, 3)], notes: variableNotes + ' 途中停止なしという前提を保持し、各段1サイクル、連続投入、空の初期状態を教材の条件として示す。',
  build(values) {
    const [n, depth] = programs[selectCase(values, programs.length)];
    return { prompt: [p('すべての命令が' + depth + 'サイクルで完了するパイプライン制御のコンピュータで、' + n + '命令を実行するのに何サイクル必要か。すべての命令は途中で停止することなく実行できる。'),
      p('教材で補った条件：初期状態は空で、各段は1サイクルを要する。先頭の段へ毎サイクル1命令ずつ投入する。')],
      choices: strings([n, n + 1, n + depth - 1, n + depth].map(String)), correctIndex: 2,
      explanation: '最初の命令の完了には' + depth + 'サイクル、残り' + (n - 1) + '命令は各1サイクル後に順次完了する。したがって全体は' + depth + '＋' + (n - 1) + '＝' + (n + depth - 1) + 'サイクルである。' };
  },
};
const memoryOptions = ['仮想記憶の大きさの設定値を増やす。','磁気ディスク上の不要なファイルを消去する。','接続してある周辺装置を外す。','ワークシート中の未使用の列を表示しないようにする。'];
const memoryCases = [
  { needed: 640, cap: 512, free: 1024 }, { needed: 640, cap: 1024, free: 256 },
  { needed: 768, cap: 640, free: 1280 }, { needed: 768, cap: 1280, free: 512 },
];
export const legacy2005AutumnAm34Definition: GenerationDefinition = {
  source: '2005h17a-fe-am-34', title: '仮想記憶を利用するPCでメモリ不足に対処する', sourceAnswer: 'ア', reference: [0], version: '3.7.0',
  fields: [field('スワップに必要な量・設定上限・ディスク空き容量', 0, 3)], notes: variableNotes + ' ワープロを起動する前に不足したスワップの制約を比較し、増設前に有効な処置を選ぶ。四肢の役割・順序を保つ。',
  build(values) {
    const { needed, cap, free } = memoryCases[selectCase(values, memoryCases.length)];
    const limited = cap < needed;
    return { prompt: [p('仮想記憶機能があるパソコンで表計算ソフトの使用中にワープロを起動しようとすると、メモリ不足で起動できなかった。物理メモリ増設までの対処として有効な手段はどれか。'),
      p('教材で補った条件：追加で必要なスワップ領域は' + needed + 'Mバイト、設定で追加できる上限は' + cap + 'Mバイト、格納先の空きは' + free + 'Mバイトである。これらの制限以外に不足はなく、設定上限は変更でき、削除可能な不要ファイルも十分ある。周辺装置の取り外しと列の非表示は必要量に影響しない。')],
      choices: strings(memoryOptions), correctIndex: limited ? 0 : 1,
      explanation: '追加取得できる領域は設定上限と実際の空きの小さい方で決まる。この場合は' + (limited ? '空き容量は十分で、設定上限' + cap + 'Mバイトを引き上げる' : '設定上限は十分で、ディスクの空き' + free + 'Mバイトを増やす') + 'ことで、必要な' + needed + 'Mバイトを確保できる。' };
  },
};
const testCases = [
  ['新システムを構築する際、システムテスト工程で行うのはどれか。','全体を組み合わせた初回試験で、想定する同時利用者数で応答を測る。修正後の再試験は行っていない。',0,'負荷を掛けてシステム全体が応答性能を満たすかを確認する。'],
  ['二つのモジュールを初めて接続した段階で行うテストはどれか。','受け渡す引数の形式と境界値、戻り値が一致することを調べる。',1,'接続した二つのモジュールにおけるデータの受渡しを調べるインタフェーステストである。'],
  ['一つのモジュールを単独で初めて実行し、定められた入力に対する出力を確かめるテストはどれか。','他のモジュールへの呼出しはテスト用の代替処理を使い、モジュール仕様の入出力を確認する。',2,'単一モジュールに仕様書どおりの動作をさせ、他との接続や負荷は対象にしない。'],
  ['新システムの不具合を修正した後、以前動作していた機能への影響を調べるテストはどれか。','過去に合格したテストを同じ条件でもう一度実行する。',3,'変更によって以前の正常な動作が損なわれていないかを調べるレグレッションテストである。'],
] as const;
export const legacy2005AutumnAm43Definition: GenerationDefinition = {
  source: '2005h17a-fe-am-43', title: '開発時のテストの目的と範囲', sourceAnswer: 'ア', reference: [0], version: '3.7.0',
  fields: [field('試験を行う段階と観測する対象', 0, 3)], notes: variableNotes + ' 変更前後と試験対象を特定し、元の4テストのうち目的に合うものを選ぶ。',
  build(values) {
    const [stem, condition, index, explanation] = testCases[selectCase(values, testCases.length)];
    return { prompt: [p(stem),p('教材で補った条件：' + condition)], choices: strings(['負荷テスト','モジュール間のインタフェーステスト','モジュール仕様書に基づいた動作確認テスト','レグレッションテスト']), correctIndex: index, explanation };
  },
};
