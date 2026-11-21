import { DataError } from '../errors';
import { field, p, table, variableNotes, type GenerationDefinition } from './definition';

const properties = {
  a: {
    term: '信頼性',
    description: '期待どおりの結果が安定して得られ，行動や処理も意図した流れに沿っている性質。',
  },
  b: {
    term: '真正性',
    description: '利用者や機器などが示した身元が，実際の身元と一致している性質。',
  },
  c: {
    term: '可用性',
    description: '権限がある主体が必要とする時点で，情報やシステムの機能にアクセスし，利用できる性質。',
  },
  d: {
    term: '機密性',
    description: '情報を扱える範囲が権限のある相手に限られ，それ以外には内容が伝わらず，利用もできない性質。',
  },
};

const choiceRows = [['a', 'c'], ['b', 'a'], ['b', 'd'], ['d', 'a']] as const;

export const legacy2018AutumnAm39Definition: GenerationDefinition = {
  source: '2018h30a-fe-am-39',
  title: '情報セキュリティの二つの特性と説明',
  sourceAnswer: 'イ',
  version: '3.7.0',
  fields: [field('対応させる二つの特性', 0, choiceRows.length - 1)],
  reference: [1],
  notes: variableNotes + ' 原冊子p.19。a〜dの四説明と，二列・四肢の組と列の順序を維持する。'
    + '問う二特性の組を変える。JIS Q 27000:2014で扱う概念を独立に記述し，規格の定義文や原画像を使用しない。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= choiceRows.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2018年度秋期旧午前問39の組合せ指定が範囲外です');
    }

    const [left, right] = choiceRows[index];
    const headings = [properties[left].term, properties[right].term];
    return {
      prompt: [
        p('JIS Q 27000:2014で扱う' + headings.join('と') + 'について，下のa〜dを対応させた組はどれか。'),
        ...Object.entries(properties).map(([letter, property]) => p(letter + '　' + property.description)),
      ],
      choices: choiceRows.map(row => [table('特性と説明の組合せ', headings, [[...row]])]),
      correctIndex: index,
      explanation: headings[0] + 'は' + left + '，' + headings[1] + 'は' + right + 'に対応する。'
        + ' aは動作と結果の一貫性，bは身元の一致，cは必要時に利用できること，dは許可されていない相手への開示や利用の防止に着目している。',
    };
  },
};
