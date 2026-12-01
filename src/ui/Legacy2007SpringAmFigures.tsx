import { availabilityProfile } from '../core/generators/legacy-2007-spring-am-33';
import { Legacy2007SpringAm33Figure } from './Legacy2007SpringAm33Figure';
import { legacy2007SpringAm0126FigureRenderers } from './Legacy2007SpringAm0126Figures';
import { legacy2007SpringAm5480FigureRenderers } from './Legacy2007SpringAm5480Figures';

export const spring2007AmFigureRenderers = [
  ...legacy2007SpringAm0126FigureRenderers,
  ...legacy2007SpringAm5480FigureRenderers,
  { profile: availabilityProfile, component: Legacy2007SpringAm33Figure },
];
