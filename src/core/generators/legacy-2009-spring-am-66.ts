import { DataError } from '../errors';
import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const processes = [
  {
    name: '企画',
    purpose: '事業の目標から，何をどの方向でシステム化するかを定め，実現までの進め方を具体的な計画にまとめる。',
    explanation: '企画で得るのは，経営・事業上の目標を達成するためのシステム化方針と実施計画である。',
  },
  {
    name: '品質保証',
    purpose: 'でき上がった成果物と仕事の進め方の両方を点検し，事前に定めた条件や計画を満たしていることに確証を得る。',
    explanation: '品質保証では，成果物と作業プロセスが定められた要求や計画に合っていることを確かめる。',
  },
  {
    name: '問題解決',
    purpose: '見つかった問題を漏れなく取り上げ，原因や影響を調べる。対処の担当と進み具合を管理し，問題が解消されたことを確かめる。',
    explanation: '問題解決は発見した問題を特定し，分析して対処を追跡し，解決までを確実にする活動である。',
  },
  {
    name: '文書化',
    purpose: '各作業から得たシステムやソフトウェアの情報を読み返せる資料にまとめ，変更が生じれば内容を更新する。',
    explanation: '文書化では各プロセスで生じたシステムやソフトウェアに関する情報を文書として残し，維持する。',
  },
];

export const legacy2009SpringAm66Definition: GenerationDefinition = {
  source: '2009h21h-fe-am-66',
  title: '共通フレーム2007のプロセスの目的',
  sourceAnswer: 'ア',
  version: '3.7.0',
  fields: [field('目的を選ぶプロセス', 0, processes.length - 1)],
  reference: [0],
  notes: variableNotes + ' 原冊子p.26。共通フレーム2007第1版を前提に，プロセスを示して目的を四つの説明から選ぶ。'
    + '企画・品質保証・問題解決・文書化の並びを保ち，本文で問うプロセスを切り替える。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= processes.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2009年度春期旧午前問66のプロセス指定が範囲外です');
    }

    const process = processes[index];
    return {
      prompt: [p('共通フレーム2007で扱う' + process.name + 'プロセスの目的に当てはまるものはどれか。')],
      choices: strings(processes.map(candidate => candidate.purpose)),
      correctIndex: index,
      explanation: process.explanation + ' 四肢は順に，システム化の方向付けと計画，作業と成果の品質の確証，個々の問題の解決，作業から得た情報の文書化と維持に対応する。',
    };
  },
};
