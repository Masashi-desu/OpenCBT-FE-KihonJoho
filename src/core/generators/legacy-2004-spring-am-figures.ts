import { spring2004RouterFigure } from './legacy-2004-spring-am-supplement';
import { legacy2004SpringAm2753Figures } from './legacy-2004-spring-am-27-53-figures';
import { legacy2004SpringAm0126Figures } from './legacy-2004-spring-am-01-26-figures';
import { legacy2004SpringAm5480Figures } from './legacy-2004-spring-am-54-80-figures';

export const spring2004AmFigures = [
  ...legacy2004SpringAm0126Figures,
  ...legacy2004SpringAm2753Figures,
  ...legacy2004SpringAm5480Figures,
  spring2004RouterFigure,
];
