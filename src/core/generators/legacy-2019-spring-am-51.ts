import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const processGroups = [
  {
    term: 'コミュニケーション',
    firstPurpose: '関係者ごとに必要な進捗や決定事項を把握し、その情報を知らせる頻度と手段を決める。',
    secondPurpose: '関係者に必要な情報を予定に沿って届け、予定されていなかった照会にも必要な情報を提供する。',
    reason: '関係者が必要とする情報を把握し、適切な時期と方法で届ける活動を扱う。',
  },
  {
    term: 'スコープ',
    firstPurpose: '窓口での待ち時間を短くするため、作る予約画面、予約を受け付ける条件、今回変更する受付業務と変更しない業務を明らかにする。',
    secondPurpose: '成果物の予約画面に予約内容を変更できる機能を加えるとき、電話受付の負担を減らす効果を十分に得ながら、公開の遅れや利用者の混乱を抑えられるよう、追加する機能の範囲を調整する。',
    reason: '達成したい目標、提供する成果物、満たす要件、含める作業と除く作業を定め、その範囲が変わるときに影響を管理する。',
  },
  {
    term: '調達',
    firstPurpose: '機器を入手する前に、外部へ依頼する内容と、見積依頼から契約に至る手順を決める。',
    secondPurpose: '候補企業から提案を受け、価格や納入条件を比較して契約先を決める。',
    reason: '外部から製品やサービスを入手する計画を立て、供給者の選定や契約を進める活動を扱う。',
  },
  {
    term: 'リスク',
    firstPurpose: '担当者が離任する可能性や、新しい技術を予定より早く使える可能性など、起きるか分からない事象を洗い出し、目標への影響を記録する。',
    secondPurpose: '洗い出した事象について、起きたときの不利益を抑える対策や、得られる好機を生かす準備を決める。',
    reason: '将来起きるか分からない事象を特定し、その好影響や悪影響に備える。成果物の追加や削除の影響を管理する活動とは、焦点が異なる。',
  },
] as const;
const cases = [1, 0, 2, 3] as const;

export const legacy2019SpringAm51Definition: GenerationDefinition = {
  source: '2019h31h-fe-am-51',
  title: 'プロジェクトマネジメントの対象群',
  version: '3.2.0',
  fields: [field('caseIndex', 0, cases.length - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  notes: variableNotes + ' IPA問51の肯定の対象群選択、目的1・目的2の独立記述と4肢を維持する。候補0は当時のISO 21500:2012の4.3.11・4.3.14に対応する独自事例。目的1は目標・成果物・要求・境界、目的2は成果物の変更による利点と不利益の調整を保つ。候補1〜3は他の各対象群に属する二つの独自目的で置き換える。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= cases.length)
      throw Error('PARAMETER_CONSTRAINT');
    const correctIndex = cases[caseIndex];
    const { term, firstPurpose, secondPurpose, reason } = processGroups[correctIndex];
    const otherExplanations = processGroups.filter(other => other.term !== term)
      .map(other => `${other.term}では、${other.reason}`);
    return {
      prompt: [
        p('プロジェクトマネジメントにおいて、次の二つの目的を持つプロセスがいずれも含まれる対象群はどれか。'),
        p('〔目的〕'),
        p(`目的1　${firstPurpose}`),
        p(`目的2　${secondPurpose}`),
      ],
      choices: strings(processGroups.map(group => group.term)),
      correctIndex,
      explanation: [`${term}では、${reason}`, ...otherExplanations].join(''),
    };
  },
};
