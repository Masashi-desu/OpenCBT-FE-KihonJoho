import { legacy2004AutumnPm0105Figures } from './legacy-2004-autumn-pm-01-05-figures';
import { legacy2004AutumnPm0609Figures } from './legacy-2004-autumn-pm-06-09-figures';
import { legacy2004AutumnPm1013Figures } from './legacy-2004-autumn-pm-10-13-figures';

import { autumn2004Pm1Figure } from './legacy-2004-autumn-pm-1';

import { penDrawing } from './legacy-2004-autumn-pm-10';

import { phoneTimeline } from './legacy-2004-autumn-pm-12';

export const autumn2004PmFigures = [
  phoneTimeline,
  penDrawing,
  autumn2004Pm1Figure,
  ...legacy2004AutumnPm0105Figures,
  ...legacy2004AutumnPm0609Figures,
  ...legacy2004AutumnPm1013Figures,
];
