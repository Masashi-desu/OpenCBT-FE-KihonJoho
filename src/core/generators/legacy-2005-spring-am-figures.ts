import { spring2005SupplementFigures } from './legacy-2005-spring-am-supplement';
import { legacy2005SpringAm2753Figures } from './legacy-2005-spring-am-27-53-figures';
import { legacy2005SpringAm0126Figures } from './legacy-2005-spring-am-01-26-figures';
import { legacy2005SpringAm5480Figures } from './legacy-2005-spring-am-54-80-figures';

export const spring2005AmFigures = [
  ...legacy2005SpringAm0126Figures,
  ...legacy2005SpringAm2753Figures,
  ...legacy2005SpringAm5480Figures,
  ...spring2005SupplementFigures,
];
