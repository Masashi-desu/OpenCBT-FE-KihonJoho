import { legacy2005AutumnAm11Definition, legacy2005AutumnAm17Definition, legacy2005AutumnAm34Definition, legacy2005AutumnAm43Definition } from './legacy-2005-autumn-am-supplement';
import { legacy2005AutumnAm01To26Definitions } from './legacy-2005-autumn-am-01-26';
import { legacy2005AutumnAm27To53Definitions } from './legacy-2005-autumn-am-27-53';
import { legacy2005AutumnAm54To80Definitions } from './legacy-2005-autumn-am-54-80';

export const autumn2005MorningBooklet = {
  taskId: 'S3-045',
  definitions: [
    ...legacy2005AutumnAm01To26Definitions,
    ...legacy2005AutumnAm27To53Definitions,
    ...legacy2005AutumnAm54To80Definitions,
    legacy2005AutumnAm11Definition, legacy2005AutumnAm17Definition, legacy2005AutumnAm34Definition, legacy2005AutumnAm43Definition,
  ].sort((a,b) => Number(a.source.split('-').at(-1)) - Number(b.source.split('-').at(-1))),
  isCommonContext: () => false,
};
