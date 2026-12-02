import { legacy2008SpringAm67Definition } from './legacy-2008-spring-am-67';
import { legacy2008SpringAm69Definition } from './legacy-2008-spring-am-69';
import { legacy2008SpringAm70Definition } from './legacy-2008-spring-am-70';
import { legacy2008SpringAm01To26Definitions } from './legacy-2008-spring-am-01-26';
import { legacy2008SpringAm27To53Definitions } from './legacy-2008-spring-am-27-53';
import { legacy2008SpringAm54To80Definitions } from './legacy-2008-spring-am-54-80';

export const spring2008MorningBooklet = {
  taskId: 'S3-035',
  definitions: [
    ...legacy2008SpringAm01To26Definitions,
    ...legacy2008SpringAm27To53Definitions,
    ...legacy2008SpringAm54To80Definitions,
    legacy2008SpringAm69Definition,
    legacy2008SpringAm70Definition,
    legacy2008SpringAm67Definition,
  ].sort((left, right) => Number(left.source.split('-').at(-1)) - Number(right.source.split('-').at(-1))),
  isCommonContext: () => false,
};
