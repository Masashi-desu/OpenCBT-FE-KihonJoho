import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const concepts = [
  {
    name: '既知の誤り（既知のエラー）',
    choice: 'サービス障害が起きた原因まで判明した問題か、原因を調査中でも、別の運用手順でサービスへの支障を減らすか防げると確認できた問題。',
    explanation: '原因が分かった場合と、原因が未解明でも影響を減らすか取り除く回避策が見つかった場合のどちらも該当する。根本原因の特定と回避策が両方そろうまで待つ必要はない。',
  },
  {
    name: 'サービスデスクが新しく受け付けたインシデント',
    choice: '利用者からサービスデスクへの連絡で判明し、窓口が初めて記録した予定外のサービス停止。原因や対処はまだ調査していない。',
    explanation: 'この例は予期しないサービス停止を知らせたもの。停止という事象の受付では、その原因や影響を抑える方法まで分かったとはいえない。',
  },
  {
    name: 'サービスマネジメント計画上の不備',
    choice: 'サービスの運営計画を見直したところ、一部署が担当するはずの当番が二つの部署に割り当てられ、別の運用作業には担当が割り当てられていなかった。',
    explanation: '計画の中で役割分担に食い違いや記載漏れがある。稼働中のサービスに影響する問題の原因を解明した例ではない。',
  },
  {
    name: 'プログラムの静的検査で見つかった誤り',
    choice: 'プログラムを動かさずに命令の記述を確認したところ、型の異なるデータをそのまま代入している箇所が見つかった。',
    explanation: '実行に先立ってソースを点検して見つけた不具合である。これだけでは、サービスの不具合との関係や影響を抑える方法を確認したことにはならない。',
  },
] as const;

export const legacy2014SpringAm56Definition: GenerationDefinition = {
  source: '2014h26h-fe-am-56',
  title: 'ITサービスマネジメントにおける既知の誤り',
  version: '3.2.0',
  fields: [field('caseIndex', 0, concepts.length - 1)],
  reference: [0],
  sourceAnswer: 'ア',
  notes: variableNotes + ' 2014春問56の肯定の説明選択と原順4択。JIS Q 20000-1:2012の原因又は回避策という判定条件を保持した独立記述。候補0は既知の誤り、候補1〜3はインシデント受付、運営計画上の不備、静的検査で見つけた誤り。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= concepts.length)
      throw Error('PARAMETER_CONSTRAINT');
    const selected = concepts[caseIndex];
    const rest = concepts.filter(concept => concept !== selected);
    return {
      prompt: [p(`ITサービスマネジメントで「${selected.name}」に当たる説明はどれか。`)],
      choices: strings(concepts.map(concept => concept.choice)),
      correctIndex: caseIndex,
      explanation: [selected, ...rest].map(concept => `${concept.name}：${concept.explanation}`).join('\n'),
    };
  },
};
