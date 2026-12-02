import { legacy2004SpringAm11Definition, legacy2004SpringAm23Definition, legacy2004SpringAm25Definition, legacy2004SpringAm39Definition, legacy2004SpringAm46Definition, legacy2004SpringAm49Definition, legacy2004SpringAm53Definition, legacy2004SpringAm55Definition, legacy2004SpringAm73Definition } from './legacy-2004-spring-am-supplement';
import { legacy2004SpringAm01To26Definitions } from './legacy-2004-spring-am-01-26';
import { legacy2004SpringAm27To53Definitions } from './legacy-2004-spring-am-27-53';
import { legacy2004SpringAm54To80Definitions } from './legacy-2004-spring-am-54-80';

export const spring2004MorningBooklet = {
  taskId: 'S3-051',
  definitions: [
    ...legacy2004SpringAm01To26Definitions,
    ...legacy2004SpringAm27To53Definitions,
    ...legacy2004SpringAm54To80Definitions,
    legacy2004SpringAm11Definition, legacy2004SpringAm23Definition, legacy2004SpringAm25Definition, legacy2004SpringAm39Definition, legacy2004SpringAm46Definition, legacy2004SpringAm49Definition, legacy2004SpringAm53Definition, legacy2004SpringAm55Definition, legacy2004SpringAm73Definition,
  ].sort((a,b) => Number(a.source.split('-').at(-1)) - Number(b.source.split('-').at(-1))),
  isCommonContext: () => false,
};
