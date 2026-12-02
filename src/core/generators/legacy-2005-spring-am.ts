import { legacy2005SpringAm34Definition, legacy2005SpringAm37Definition, legacy2005SpringAm38Definition, legacy2005SpringAm64Definition, legacy2005SpringAm68Definition, legacy2005SpringAm72Definition } from './legacy-2005-spring-am-supplement';
import { isSpring2005SpreadsheetContext } from './legacy-2005-spring-am-spreadsheet-reference';
import { legacy2005SpringAm01To26Definitions } from './legacy-2005-spring-am-01-26';
import { legacy2005SpringAm27To53Definitions } from './legacy-2005-spring-am-27-53';
import { legacy2005SpringAm54To80Definitions } from './legacy-2005-spring-am-54-80';

export const spring2005MorningBooklet = {
  taskId: 'S3-047',
  definitions: [
    ...legacy2005SpringAm01To26Definitions,
    ...legacy2005SpringAm27To53Definitions,
    ...legacy2005SpringAm54To80Definitions,
    legacy2005SpringAm34Definition, legacy2005SpringAm37Definition, legacy2005SpringAm38Definition, legacy2005SpringAm64Definition, legacy2005SpringAm68Definition, legacy2005SpringAm72Definition,
  ].sort((a,b) => Number(a.source.split('-').at(-1)) - Number(b.source.split('-').at(-1))),
  isCommonContext: isSpring2005SpreadsheetContext,
};
