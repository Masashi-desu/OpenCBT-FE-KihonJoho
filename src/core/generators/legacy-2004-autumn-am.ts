import { isAutumn2004SpreadsheetContext } from './legacy-2004-autumn-am-spreadsheet-reference';
import { legacy2004AutumnAm01To26Definitions } from './legacy-2004-autumn-am-01-26';
import { legacy2004AutumnAm27To53Definitions } from './legacy-2004-autumn-am-27-53';
import { legacy2004AutumnAm54To80Definitions } from './legacy-2004-autumn-am-54-80';
import { legacy2004AutumnAm22Definition } from './legacy-2004-autumn-am-22';
import { legacy2004AutumnAm39Definition } from './legacy-2004-autumn-am-39';
import { legacy2004AutumnAm26Definition, legacy2004AutumnAm33Definition,
  legacy2004AutumnAm45Definition } from './legacy-2004-autumn-am-reviewed-knowledge';

export const autumn2004MorningBooklet = {
  taskId: 'S3-049',
  definitions: [
    ...legacy2004AutumnAm01To26Definitions,
    ...legacy2004AutumnAm27To53Definitions,
    ...legacy2004AutumnAm54To80Definitions,
    legacy2004AutumnAm22Definition, legacy2004AutumnAm26Definition, legacy2004AutumnAm33Definition,
    legacy2004AutumnAm39Definition, legacy2004AutumnAm45Definition,
  ].sort((a, b) => Number(a.source.split('-').at(-1)) - Number(b.source.split('-').at(-1))),
  isCommonContext: isAutumn2004SpreadsheetContext,
};
