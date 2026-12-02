import { transactionFigure } from './legacy-2004-spring-pm-2-model';
import { circleSchematic } from './legacy-2004-spring-pm-6-figures';
import { mergeFigure } from './legacy-2004-spring-pm-4';
import { spring2004Pm3Figure } from './legacy-2004-spring-pm-3-figures';
import { legacy2004SpringPm0105Figures } from './legacy-2004-spring-pm-01-05-figures';
import { legacy2004SpringPm0609Figures } from './legacy-2004-spring-pm-06-09-figures';
import { legacy2004SpringPm1013Figures } from './legacy-2004-spring-pm-10-13-figures';

export const spring2004PmFigures = [
  ...legacy2004SpringPm0105Figures,
  transactionFigure,
  spring2004Pm3Figure,
  mergeFigure,
  circleSchematic,
  ...legacy2004SpringPm0609Figures,
  ...legacy2004SpringPm1013Figures,
];
