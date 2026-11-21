import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const methods = [
  {
    name: 'インタビュー法',
    aim: '端末を利用した窓口の職員の満足度を評価したい。',
    explanation: '利用者に端末を使ったときの受け止め方を直接尋ねられるので、四つの方法の中では満足度の評価に最も適している。',
  },
  {
    name: 'ヒューリスティック評価',
    aim: '端末の試作段階で、利用者を集める前に、画面設計に詳しい評価者が、表示の一貫性や誤操作の防ぎ方などの経験則に沿って問題点を見つけたい。',
    explanation: '評価者が設計上の経験則に照らし、利用者がつまずきそうな箇所を点検する。',
  },
  {
    name: 'ユーザビリティテスト',
    aim: '窓口の職員に試験用の端末で決められた貸出課題をやってもらい、どの画面で手が止まるかを観察しながら、完了できたかと所要時間を測りたい。',
    explanation: '想定する利用者に実際の課題を行ってもらい、達成状況や所要時間などを観察・計測する。利用後の質問を組み合わせれば満足度も調べられる。',
  },
  {
    name: 'ログデータ分析法',
    aim: '運用開始後の1か月分の操作記録を集計し、どの画面から前の画面に戻る操作が多いか、日ごとの傾向を調べたい。',
    explanation: '端末に蓄積された操作記録から実際の操作傾向を調べる。記録だけから個々の利用者の気持ちは直接分からない。',
  },
] as const;

export const legacy2010AutumnAm27Definition: GenerationDefinition = {
  source: '2010h22a-fe-am-27',
  title: '使用性の評価方法',
  version: '3.7.0',
  fields: [field('caseIndex', 0, methods.length - 1)],
  reference: [0],
  sourceAnswer: 'ア',
  notes: variableNotes + ' 2010秋問27の肯定の方法選択と原順4択。JIS Z 8521:1999の対象製品・利用者・目的・利用状況と、有効さ・効率・満足度を独立事例で表す。候補0の評価対象は利用者の満足度。他は経験則での専門家点検、課題の観察、運用時の履歴分析。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= methods.length)
      throw Error('PARAMETER_CONSTRAINT');

    const selected = methods[caseIndex];
    const rest = methods.filter(method => method !== selected);
    return {
      prompt: [
        p('図書館で開館中に貸出窓口の職員が端末を使って本の貸出を登録する作業を、JIS Z 8521:1999に沿って評価する。貸出を正しく終えられるか（有効さ）、そのための時間や手間（効率）、使ったときの不快感の少なさや端末の使用をどれだけ好ましく受け止めたか（満足度）を確かめる。'),
        p(`${selected.aim} この目的に最も適した方法はどれか。`),
      ],
      choices: strings(methods.map(method => method.name)),
      correctIndex: caseIndex,
      explanation: [selected, ...rest].map(method => `${method.name}：${method.explanation}`).join('\n'),
    };
  },
};
