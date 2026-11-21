import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const cases = [
  {
    situation: 'サービスデスクは、受け付けた障害を手掛かりに原因を調べるため、問題を登録した。',
    correctChoice: '問題の記録から、登録のきっかけとなったインシデントの記録をたどれるように関連付ける。',
    reason: '調査の起点となった障害と、その原因を調べる記録を対応付ける。',
  },
  {
    situation: '異なる二つの事業所で同じ業務サービスが停止した。両方の停止の記録を受け、共通する原因を調べるため一つの問題を登録した。',
    correctChoice: '調査の起点になった二つの停止の記録を、一つの問題の記録に関連付ける。',
    reason: '一件の問題を調査するときも、きっかけとなったインシデントが複数あれば、それぞれをたどれるようにする。',
  },
  {
    situation: '三件の障害報告のうち二件から共通原因の調査が始まり、問題を登録した。残る一件は別の原因による障害と分かった。',
    correctChoice: '問題を登録するきっかけとなった二件の記録をひも付け、別の原因だった報告を調査の起点には含めない。',
    reason: '発生時期が近いことだけで関連付けるのではなく、実際にその問題の登録につながった記録を識別する。',
  },
  {
    situation: '共有フォルダで起きた障害の原因が分かり、回避策と併せて既知の誤りとして記録した。その後、恒久対策を確認して問題の記録を終了する。',
    correctChoice: '問題の記録を終了した後も、調査の起点となった障害の記録と、その記録への参照を履歴として残す。',
    reason: '問題の終了後も、開始のきっかけと対策の経緯をたどれるようにする。',
  },
] as const;
const classification = '問題とインシデントでは、必ず別の分類基準を使って記録する。';
const oneToOne = '一つの問題の記録に関連付けられるインシデントの記録は、常に一件だけである。';
const removal = '既知の誤りが分かった状態で問題の記録を終了するときは、調査の起点となったインシデントの記録を消去する。';
const review = 'JIS Q 20000-1:2012は、インシデントや問題を記録して管理する手続を求める。起点となったインシデントの参照はITIL 2011の問題記録で示される運用である。日時や関連機器などは、実務で状況に応じて記す項目の例である。分類基準は両方で共通にでき、関連する記録数を一件に限定する必要はない。既知の誤りを記録したことを理由に障害履歴を消去しない。';

export const legacy2016SpringAm56Definition: GenerationDefinition = {
  source: '2016h28h-fe-am-56',
  title: 'インシデントと問題の記録',
  version: '3.2.0',
  fields: [field('caseIndex', 0, cases.length - 1)],
  reference: [0],
  sourceAnswer: 'ウ',
  answerVariation: 'fixed',
  notes: variableNotes + ' IPA問56の肯定の記録関係選択と4肢の役割を維持する。登録起点の数・無関係の記録の混在・問題終了時の状態を変えて、参照対象と保持の判断を本文で変える。肢の役割を変えて別の誤りを問うと原形式の学習点が失われるため、概念上の正答は固定する。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= cases.length)
      throw Error('PARAMETER_CONSTRAINT');
    const { situation, correctChoice, reason } = cases[caseIndex];
    return {
      prompt: [p(`ITサービスマネジメントで、${situation}インシデントの記録と問題の記録の関係について、適切なものはどれか。`)],
      choices: strings([classification, oneToOne, correctChoice, removal]),
      correctIndex: 2,
      explanation: reason + review,
    };
  },
};
