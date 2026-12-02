import { q12 } from './legacy-2004-autumn-pm-12';
import { q10 } from './legacy-2004-autumn-pm-10';
import { q11 } from './legacy-2004-autumn-pm-11';
import { q13 } from './legacy-2004-autumn-pm-13';

export const autumn2004PmLanguageDrafts = [
  { number: 11, ...q11 },
  { number: 13, ...q13 },
];
export const legacy2004AutumnPm10To13Definitions = [q10.definition, q11.definition, q12.definition, q13.definition];
