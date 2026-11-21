import { DataError } from '../errors';
import { variableNotes, type GenerationDefinition } from './definition';
import { legacy2008SpringAm69Definition } from './legacy-2008-spring-am-69';

export const legacy2010SpringAm80Definition: GenerationDefinition = {
  source: '2010h22h-fe-am-80',
  title: legacy2008SpringAm69Definition.title,
  sourceAnswer: 'エ',
  version: '3.7.0',
  fields: legacy2008SpringAm69Definition.fields.map(field => ({ ...field })),
  reference: [...legacy2008SpringAm69Definition.reference],
  answerVariation: 'fixed',
  notes: variableNotes + ' 原冊子p.35。JIS Q 27001:2006におけるISMS確立の三作業，番号，四肢の順序が2008年度春期の旧午前問69と一致する。'
    + '同じ作業順序の実装を共有し，2010年度の原問番号と出典に対応させる。',
  build(values) {
    try {
      return legacy2008SpringAm69Definition.build(values);
    } catch (error) {
      if (error instanceof DataError && error.code === 'PARAMETER_CONSTRAINT') {
        throw new DataError('PARAMETER_CONSTRAINT', '2010年度春期旧午前問80の場面指定が範囲外です');
      }
      throw error;
    }
  },
};
