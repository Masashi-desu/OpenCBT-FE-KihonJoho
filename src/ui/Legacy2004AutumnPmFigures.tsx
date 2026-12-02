import { legacy2004AutumnPm0105FigureRenderers } from './Legacy2004AutumnPm0105Figures';
import { legacy2004AutumnPm0609FigureRenderers } from './Legacy2004AutumnPm0609Figures';
import { legacy2004AutumnPm1013FigureRenderers } from './Legacy2004AutumnPm1013Figures';

import { autumn2004Pm1Figure } from '../core/generators/legacy-2004-autumn-pm-1';
import { Legacy2004AutumnPm1Figure } from './Legacy2004AutumnPm1Figure';

import { penDrawing } from '../core/generators/legacy-2004-autumn-pm-10';
import { Legacy2004AutumnPm10Figure } from './Legacy2004AutumnPm10Figure';

import { phoneTimeline } from '../core/generators/legacy-2004-autumn-pm-12';
import { Legacy2004AutumnPm12Figure } from './Legacy2004AutumnPm12Figure';

export const autumn2004PmFigureRenderers = [
  { profile: phoneTimeline.profile, component: Legacy2004AutumnPm12Figure },
  { profile: penDrawing.profile, component: Legacy2004AutumnPm10Figure },
  { profile: autumn2004Pm1Figure.profile, component: Legacy2004AutumnPm1Figure },
  ...legacy2004AutumnPm0105FigureRenderers,
  ...legacy2004AutumnPm0609FigureRenderers,
  ...legacy2004AutumnPm1013FigureRenderers,
];
