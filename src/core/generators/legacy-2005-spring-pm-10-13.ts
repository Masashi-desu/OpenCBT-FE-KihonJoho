import { q10 } from './legacy-2005-spring-pm-10';
import { q11 } from './legacy-2005-spring-pm-11';
import { q12 } from './legacy-2005-spring-pm-12';
import { q13 } from './legacy-2005-spring-pm-13';

export const spring2005PmLanguageDrafts = [
  { number: 12, ...q12 },
  { number: 13, ...q13 },
];
export const legacy2005SpringPm10To13Definitions = [q10.definition,q11.definition,...spring2005PmLanguageDrafts.map(row => row.definition)];
