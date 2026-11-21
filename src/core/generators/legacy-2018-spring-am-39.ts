import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const properties = [
  {
    term: '真正性',
    situation: 'あるオンラインサービスの画面に、提供元として甲社が表示されている。実際にそのサービスを提供しているのも甲社である。ここでは、表示上の提供元と実際の提供元が一致することに着目する。',
    reason: '表示された身元と実際の身元が一致する性質である。この事例ではサービスが示す提供元と実際の提供元が同じである。',
  },
  {
    term: '信頼性',
    situation: '所定の承認条件で結果を判定する申請システムがある。同じ条件の下で独立に実行した複数回の処理で、いずれも所定の承認条件に沿った結果が得られることに着目する。',
    reason: 'システムが意図どおりに一貫して動作する性質である。この事例では、同じ条件で同じ承認ルールが適用される。',
  },
  {
    term: '責任追跡性',
    situation: '申請台帳の記載内容が変更された。後日、担当者ごとの操作記録を調べることで、その変更を実行した担当者を一人に特定できることに着目する。',
    reason: '行為を後から実行者までたどれる性質である。この事例では、操作記録から当該変更の実行者を特定できる。',
  },
  {
    term: '否認防止',
    situation: '申請を承認した当事者が、後日、自分は承認していないと主張した。この場合でも、当事者以外の者が検証できる証拠を用いて、その当事者が承認した事実を示せることに着目する。',
    reason: '行為の当事者が後から事実を争っても、検証できる証拠によってその行為を示せる性質である。この事例では、第三者が承認の証拠を確かめられる。',
  },
] as const;

export const legacy2018SpringAm39Definition: GenerationDefinition = {
  source: '2018h30h-fe-am-39',
  title: '情報セキュリティの特性',
  version: '3.2.0',
  fields: [field('caseIndex', 0, properties.length - 1)],
  reference: [0],
  sourceAnswer: 'ア',
  notes: variableNotes + ' JIS Q 27000:2014を指定したIPA問39の学習対象・肯定の用語選択・4肢を維持する。規格の引用を独立作成の具体例に置き換え、候補0では元と同じ真正性を扱う。候補1〜3では着目する特性を変える。用語名を選ぶ方向は全候補で維持する。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= properties.length)
      throw Error('PARAMETER_CONSTRAINT');
    const { term, situation, reason } = properties[caseIndex];
    return {
      prompt: [p(`JIS Q 27000:2014（情報セキュリティマネジメントシステムの用語）に関連する特性を考える。${situation}この事例で着目している特性を表す用語はどれか。`)],
      choices: strings(properties.map(property => property.term)),
      correctIndex: caseIndex,
      explanation: `${term}は、${reason}真正性は相手の身元、信頼性は意図した動作の一貫性、責任追跡性は行為と実行者の対応、否認防止は事実が争われたときに示せる証拠にそれぞれ着目する。`,
    };
  },
};
