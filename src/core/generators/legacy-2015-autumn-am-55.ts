import { DataError } from '../errors';
import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const deskModels = [
  {
    name: '集中型サービスデスク',
    description: '離れた拠点からの問い合わせを，一つか少数の受付拠点に集める。対応する人員をまとめて配置しやすく，問い合わせが多いときも受け付けやすくなる。',
    explanation: '集中型は受付の担当者を物理的に集約する。複数拠点からの問い合わせを同じ人員配置で受け付けられる。',
  },
  {
    name: 'ローカルサービスデスク',
    description: '利用者が働く場所の近くで担当者が応対する。現地の言葉や慣習に合わせた案内や，重要な利用者に対する専任担当者の配置がしやすい。',
    explanation: 'ローカル型を判定する目印は利用者との物理的な近さである。言語や地域の慣習に合わせた応対，重要な利用者向けの担当配置は，その利点として挙げられる。',
  },
  {
    name: 'バーチャルサービスデスク',
    description: '別々の地域や部門で働く担当者を通信システムでつなぐ。利用者に提供する受付窓口は一つに見えるようにする。',
    explanation: 'バーチャル型は担当者が離れた場所にいても，通信の仕組みによって利用者が一つの窓口として使えるようにする。',
  },
];

const centralGovernance = '拠点ごとの担当者を含め，運営ルールや担当業務を本部が一括して管理し，どの拠点でも統一した方針で応対できるようにする。';

export const legacy2015AutumnAm55Definition: GenerationDefinition = {
  source: '2015h27a-fe-am-55',
  title: 'サービスデスクの構造と特徴',
  sourceAnswer: 'イ',
  version: '3.7.0',
  fields: [field('サービスデスクの組織形態', 0, deskModels.length - 1)],
  reference: [1],
  notes: variableNotes + ' 原冊子p.24。四肢を原問の集中型，ローカル型，バーチャル型，中央統括の順に維持する。'
    + '中央統括は窓口の組織形態を特定しないため，問う対象は三類型に限る。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= deskModels.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2015年度秋期旧午前問55の組織形態指定が範囲外です');
    }

    const selected = deskModels[index];
    return {
      prompt: [p('サービスデスクの組織構成とその特徴について，' + selected.name + 'に当てはまるものはどれか。')],
      choices: strings([...deskModels.map(model => model.description), centralGovernance]),
      correctIndex: index,
      explanation: selected.explanation + ' 四肢では順に，担当者の集約，利用者への物理的な近さ，分散した担当者と単一の受付，本部による運営方針の統一を扱っている。',
    };
  },
};
