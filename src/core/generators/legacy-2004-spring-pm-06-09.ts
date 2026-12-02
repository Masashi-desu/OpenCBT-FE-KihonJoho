import { spring2004Pm6 } from './legacy-2004-spring-pm-6';
import { q7 } from './legacy-2004-spring-pm-7';
import { q8 } from './legacy-2004-spring-pm-8';
import { q9 } from './legacy-2004-spring-pm-9';

export const spring2004Pm0609Drafts=[q7,q8,q9];
export const legacy2004SpringPm06To09Definitions= [spring2004Pm6, ...spring2004Pm0609Drafts.map(question=>question.definition)];
