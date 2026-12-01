import { legacy2006SpringAm32Definition, legacy2006SpringAm52Definition } from './legacy-2006-spring-am-32-52';
import { legacy2006SpringAm01To26Definitions } from './legacy-2006-spring-am-01-26';
import { legacy2006SpringAm27To53Definitions } from './legacy-2006-spring-am-27-53';
import { legacy2006SpringAm54To80Definitions } from './legacy-2006-spring-am-54-80';

export const spring2006MorningBooklet = {
  taskId: 'S3-043',
  definitions: [
    ...legacy2006SpringAm01To26Definitions,
    ...legacy2006SpringAm27To53Definitions,
    ...legacy2006SpringAm54To80Definitions,
    legacy2006SpringAm32Definition, legacy2006SpringAm52Definition,
  ].sort((a, b) => Number(a.source.split('-').at(-1)) - Number(b.source.split('-').at(-1))),
  isCommonContext: () => false,
};
