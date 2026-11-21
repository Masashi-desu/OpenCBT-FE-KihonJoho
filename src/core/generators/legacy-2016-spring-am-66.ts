import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const alternatives = [
  {
    term: '環境保全事業の資金調達',
    choice: '企業が、環境対策の計画と資金の使途を投資家に示し、その計画に必要な資金を募る。',
    reason: '投資家から事業資金を得る取組である。',
  },
  {
    term: 'タイプI環境ラベルの国際規格',
    choice: '製品の環境面を第三者が審査し、基準を満たした製品にラベルの表示を認める制度について、評価や認証の手順を標準化する。',
    reason: '基準設定や第三者認証に関する規格である。エコマークは、その規格に沿う制度の一例である。',
  },
  {
    term: 'グリーン電力証書の仕組み',
    choice: '再生可能エネルギーによる発電の環境価値を証書で表し、発電した電気とは別に取引できるようにする。',
    reason: '電気そのものとは別に、再生可能エネルギーによる発電の環境価値を証書として取引する仕組みである。',
  },
  {
    term: 'グリーン調達',
    choice: '求める品質を満たす予算内の品物やサービスを比べ、環境への影響が小さいものを、影響の低減に取り組む供給者から買い入れる。',
    reason: '必要な品質と価格を確保した上で、購入対象の環境への影響と供給者による改善の取組を評価する調達方法である。',
  },
] as const;
const cases = [3, 0, 1, 2] as const;

export const legacy2016SpringAm66Definition: GenerationDefinition = {
  source: '2016h28h-fe-am-66',
  title: 'グリーン調達',
  version: '3.2.0',
  fields: [field('caseIndex', 0, cases.length - 1)],
  reference: [0],
  sourceAnswer: 'エ',
  notes: variableNotes + ' IPA問66の肯定の説明選択・4択・各肢の概念を保持し、未確認の文言を独立編集した説明へ差し替える。候補0はグリーン調達を問う改変基準。候補1〜3は他の肢が表す概念を本文で指定する。基準の肢順は原問と対応し、解説は肢の表示順に依存しない。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= cases.length)
      throw Error('PARAMETER_CONSTRAINT');
    const correctIndex = cases[caseIndex];
    const { term, reason } = alternatives[correctIndex];
    const otherExplanations = alternatives.filter(other => other.term !== term)
      .map(other => `${other.term}は、${other.reason}`);
    return {
      prompt: [p(`${term}の説明として、適切なものはどれか。`)],
      choices: strings(alternatives.map(({ choice }) => choice)),
      correctIndex,
      explanation: [`${term}は、${reason}`, ...otherExplanations].join(''),
    };
  },
};
