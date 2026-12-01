import { spring2007AvailabilityFigure } from './legacy-2007-spring-am-33';
import { legacy2007SpringAm0126Figures } from './legacy-2007-spring-am-01-26-figures';
import { legacy2007SpringAm5480Figures } from './legacy-2007-spring-am-54-80-figures';

export const spring2007AmFigures = [
  ...legacy2007SpringAm0126Figures,
  ...legacy2007SpringAm5480Figures,
  spring2007AvailabilityFigure,
];
