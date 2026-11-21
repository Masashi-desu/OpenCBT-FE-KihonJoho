import { DataError } from '../errors';
import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const bodies = [
  {
    organization: '日本工業標準調査会',
    description: '工業標準化法に基づく経済産業省の審議会として，国家規格の新設や見直しを審議する。',
    distinction: '当時の工業標準化法第3条は日本工業標準調査会を経済産業省に置き，第11条は工業標準を制定する主務大臣に同調査会の議決を求めていた。JISの審議と制定は役割が異なる。',
  },
  {
    organization: '電気規格調査会',
    description: '電気学会に属し，電気機器や材料の試験方法・性能を扱う学会規格をまとめる。',
    distinction: '電気規格調査会は電気学会で標準化を担う組織で，電気機器などに適用するJEC規格を扱う。',
  },
  {
    organization: 'IEEE',
    description: '電気・電子分野の専門家が集まる国際的な非営利団体として，研究成果を刊行し，LANなどの技術標準も策定する。',
    distinction: 'IEEEは電気・電子分野などの専門家が参加する団体で，研究成果の刊行と技術標準の策定を行う。IEEE 802シリーズにはLANの標準が含まれる。',
  },
  {
    organization: '電子情報技術産業協会',
    description: '国内のメーカーなどが参加する産業団体として，電子部品の評価方法などを業界規格にまとめ，普及を進める。',
    distinction: '電子情報技術産業協会はJEITAの名称で，電子部品の評価方法などを業界で共通に使える規格にまとめる。',
  },
];

export const legacy2008SpringAm70Definition: GenerationDefinition = {
  source: '2008h20h-fe-am-70',
  title: '2008年当時の日本工業標準調査会',
  sourceAnswer: 'ア',
  version: '3.7.0',
  fields: [field('2008年時点の機関', 0, bodies.length - 1)],
  reference: [0],
  notes: variableNotes + ' 原冊子p.29。2008年当時の組織の役割を四つの説明から選ぶ。'
    + 'ア〜エの役割と順序を保ち，本文で問う組織を切り替え，説明・正答を対応させる。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= bodies.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2008年度春期旧午前問70の機関指定が範囲外です');
    }

    const target = bodies[index];
    return {
      prompt: [p('2008年当時の' + target.organization + 'の役割を表す説明はどれか。')],
      choices: strings(bodies.map(body => body.description)),
      correctIndex: index,
      explanation: target.distinction + ' 設置根拠と所属を押さえると，国の審議会，学会の調査会，国際的な専門家団体，産業団体の規格活動を区別できる。',
    };
  },
};
