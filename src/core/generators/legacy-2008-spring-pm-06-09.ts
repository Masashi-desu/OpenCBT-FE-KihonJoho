import { q6 } from './legacy-2008-spring-pm-6';
import { q7 } from './legacy-2008-spring-pm-7';
import { q8 } from './legacy-2008-spring-pm-8';
import { q9 } from './legacy-2008-spring-pm-9';

export const spring2008Pm0609Drafts = [q7, q8, q9];
export const legacy2008SpringPm06To09Definitions = [q6.definition, ...spring2008Pm0609Drafts.map(draft => draft.definition)];
