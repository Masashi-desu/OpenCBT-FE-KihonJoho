import { recoveryTimelineRenderer } from './Legacy2004SpringPm2Figure';
import { spring2004Pm6FigureRenderer } from './Legacy2004SpringPm6Figure';
import { spring2004Pm4FigureRenderer } from './Legacy2004SpringPm4Figure';
import { spring2004Pm3FigureRenderer } from './Legacy2004SpringPm3Figure';
import { legacy2004SpringPm0105FigureRenderers } from './Legacy2004SpringPm0105Figures';
import { legacy2004SpringPm0609FigureRenderers } from './Legacy2004SpringPm0609Figures';
import { legacy2004SpringPm1013FigureRenderers } from './Legacy2004SpringPm1013Figures';

export const spring2004PmFigureRenderers = [
  ...legacy2004SpringPm0105FigureRenderers,
  recoveryTimelineRenderer,
  spring2004Pm3FigureRenderer,
  spring2004Pm4FigureRenderer,
  spring2004Pm6FigureRenderer,
  ...legacy2004SpringPm0609FigureRenderers,
  ...legacy2004SpringPm1013FigureRenderers,
];
