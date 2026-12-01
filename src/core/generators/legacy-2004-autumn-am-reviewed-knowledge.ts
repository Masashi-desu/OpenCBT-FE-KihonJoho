import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';

type Case = { stem: string; condition: string; answer: number; reason: string; options?: string[] };

function reviewed(number: number, title: string, sourceAnswer: string, options: string[], cases: Case[]): GenerationDefinition {
  return {
    source: '2004h16a-fe-am-' + number, title, sourceAnswer, reference: [0], version: '3.7.0',
    fields: [field('比較する条件', 0, cases.length - 1)],
    notes: variableNotes + ' 本文に教材で定めた適用範囲を示す。四つの選択肢が表す技術・説明の違いを保ち、比較する条件を変える。',
    build(values) {
      const row = cases[selectCase(values, cases.length)];
      return { prompt: [p(row.stem), p('教材で補った条件：' + row.condition)], choices: strings(row.options ?? options),
        correctIndex: row.answer, explanation: row.reason };
    },
  };
}

const devices = ['磁気ディスク', '磁気テープ', '光磁気ディスク', 'フロッピーディスク'];
const drives = '選択肢の磁気ディスクは固定磁気ディスク装置を指す。ほかの装置は媒体を取り換えられる型とする。';
export const legacy2004AutumnAm26Definition = reviewed(26, '記憶装置がデータを読み取る仕組み', 'ウ', devices, [
  { stem: 'データの読取りに磁気ヘッドによる検出を用いない記憶装置はどれか。',
    condition: drives + 'ここで比較するのは記録情報を読み出す検出器の方式である。',
    answer: 2, reason: '光磁気ディスクは記録層の磁化に応じた反射光の偏光状態を光学的に検出する。磁化そのものは情報を保持している。ほかの三つはいずれも磁気ヘッドで信号を読み取る。' },
  { stem: 'データを磁気ヘッドで読み取るが、円盤状の記録面を回転させない記憶装置はどれか。',
    condition: drives, answer: 1, reason: '磁気テープは帯状の媒体を送って記録トラックを読み取る。固定磁気ディスク、光磁気ディスク、フロッピーディスクの記録面は円盤状である。' },
  { stem: 'データを磁気ヘッドで読み取る回転式の装置のうち、記録媒体に硬い円盤を用いないものはどれか。',
    condition: drives, answer: 3, reason: 'フロッピーディスクの記録面は曲げられる円盤であり、回転させて磁気ヘッドで読む。磁気テープの記録面は円盤ではなく、固定磁気ディスクは硬い円盤を使う。' },
  { stem: '硬い円盤上のトラックを磁気ヘッドで読み取る記憶装置はどれか。',
    condition: '2004年当時に一般的だった装置について、媒体の構造と読取りに用いる検出器を比較する。',
    answer: 0, reason: '磁気ディスクは硬い円盤上の磁化を磁気ヘッドで読み取る。磁気テープは帯状、フロッピーディスクは柔軟な円盤状の媒体である。光磁気ディスクは硬い円盤を使うが、読取りでは反射光の偏光状態を検出する。' },
]);

const cpuStatements = [
  '疎結合では、各ノードが同じ物理的な主記憶を共有する。',
  '疎結合では、一か所の主記憶に置かれた単一のOSが各ノードを直接制御する。',
  '密結合では各タスクをどのプロセッサでも実行できるので、タスク間で同期をとる機能が必要になる。',
  '密結合では、主としてジョブやトランザクションという一まとまりの仕事を単位に負荷を配分する。',
];
export const legacy2004AutumnAm33Definition = reviewed(33, 'マルチプロセッサ環境で働くOSの特徴', 'ウ', cpuStatements, [
  { stem: 'マルチプロセッサ環境で動作するOSの特徴として、適切な記述はどれか。',
    condition: '密結合は対称型で、同一仕様のCPU間をタスク単位で割り当てる。特定のCPUに固定するタスクはない。疎結合は独立した主記憶とOSを持つノードを通信回線で接続する。',
    answer: 2, reason: 'この対称型では並行するタスクが同じデータを更新できるので、更新を調整する同期機能が要る。疎結合の各ノードにはそれぞれ主記憶とOSがあり、密結合側の割当単位はこの条件ではタスクである。' },
  { stem: '独立したOSが動く二つのノードで、片方が生成したデータをもう片方の仕事に渡す。適切な記述はどれか。',
    condition: '疎結合で、通信回線はあるが物理的な共有メモリはない。',
    options: ['ノード間のデータは通信で受け渡し、それぞれのOSが自分の主記憶を管理する。', '両ノードが同じ主記憶のOSを直接実行する。', '一方のOSが使うメモリアドレスを相手が常に同じ物理番地として直接参照する。', '一つのCPUだけが両ノードの全命令を順に実行する。'],
    answer: 0, reason: '各ノードのアドレス空間は分かれている。相手の結果は通信で渡し、処理はそれを受け取ったノードのCPUが実行する。' },
  { stem: '主記憶を共有する2台のCPUのうち、入出力割込みの処理を一方のCPUだけに任せるとき、適切な記述はどれか。',
    condition: 'この密結合構成では、通常の利用者タスクは両CPUに割り当てられる。',
    options: ['共有主記憶があるので各ノードに別のOSだけを置く疎結合構成である。', '利用者タスクを両方が実行しても、入出力処理にはCPUの役割の違いがある。', '入出力割込みを含むすべての処理をどちらのCPUにでも等しく割り当てられる。', '共有データは常に別々のコピーなので同期は不要になる。'],
    answer: 1, reason: '入出力処理の実行先に制約があり、これは非対称な構成である。主記憶を共有することだけで全CPUの役割が同じになるわけではない。' },
  { stem: '通信回線で結んだ複数のノードの間に、独立した仕事が到着する。負荷配分について適切な記述はどれか。',
    condition: 'ジョブを実行開始前に一つのノードへ割り当て、実行開始後はそのノード内で処理する。',
    options: ['各CPUが全ノードの同じ物理メモリから命令を直接読み出す。', 'ノード間で一つのOSのメモリ領域を共有することが割当てに不可欠である。', '実行中の各命令をすべてのノードへ同時に割り当てる。', 'ノード間の負荷は、到着したジョブをどのノードに渡すかで調整できる。'],
    answer: 3, reason: 'ノード間の割当単位は一つのジョブである。CPUの命令ごとに分担したり、物理的に同じ主記憶を用意したりする必要はない。' },
]);

export const legacy2004AutumnAm45Definition = reviewed(45, 'Webの動的処理とプログラムの実行方式', 'ウ',
  ['JavaScript', 'Javaアプレット', 'Javaサーブレット', 'VBScript'], [
    { stem: 'Webの動的処理を実現するプログラムの種類で、Webサーバ側でだけ動作するものはどれか。',
      condition: '2004年当時の標準的な実行方式を比較する。あるプログラムを特定の機械にだけ配置した場合ではなく、技術自体がサーバ側のコンテナで要求と応答を処理する方式を選ぶ。',
      answer: 2, reason: 'Javaサーブレットはサーバ側のコンテナから呼び出されて要求を処理する。Javaアプレットはクライアント側のホストで実行する。JavaScriptやVBScriptにはサーバ上だけで使う例もあるが、言語自体はクライアント側でも実行できる。' },
    { stem: 'Webページに指定したJavaのクラスを当時のクライアント側の処理系で読み込み、画面に描画する方式はどれか。',
      condition: 'クライアントに対応するJavaプラグインと表示環境があるものとする。',
      answer: 1, reason: 'Javaアプレットはクライアント側のアプレットホストに読み込まれて動作する。Javaサーブレットはサーバ側、残る二つはスクリプト言語である。' },
    { stem: '利用者の操作でブラウザ上の表示を変更する。Javaのクラスを読み込まず、ECMAScriptに基づくスクリプトを用いる方式はどれか。',
      condition: '2004年当時、このスクリプトの処理系を搭載したブラウザを使う。',
      answer: 0, reason: 'JavaScriptはECMAScriptに基づく言語で、対応ブラウザのスクリプト処理系で動作する。VBScriptは別の言語であり、二つのJava方式ではJavaのクラスを使う。' },
    { stem: 'MicrosoftのWebサーバで、Visual Basic系のスクリプトをClassic ASPの処理系に渡して応答を生成する。使用するスクリプトの種類はどれか。',
      condition: '対象は2004年当時のClassic ASPで、JavaのクラスとECMAScript系の言語は使わない。',
      answer: 3, reason: 'VBScriptはVisual Basic系の構文をもち、Classic ASP上でサーバ側の処理に利用できる。VBScriptには当時の対応ブラウザ上で動く実行形態もある。' },
  ]);
