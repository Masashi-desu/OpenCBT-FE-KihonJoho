import { q6 } from './legacy-2004-autumn-pm-6';
import { q7 } from './legacy-2004-autumn-pm-7';
import { q8 } from './legacy-2004-autumn-pm-8';
import { q9 } from './legacy-2004-autumn-pm-9';

export const autumn2004Pm0609Drafts = [q7, q8, q9];
export const legacy2004AutumnPm06To09Definitions = [q6.definition, ...autumn2004Pm0609Drafts.map(draft => draft.definition)];
