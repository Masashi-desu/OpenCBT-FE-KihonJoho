import { legacy2009SpringPm2TableRenderers } from './Legacy2009SpringPm2Table';
import { legacy2009SpringPm0104FigureRenderers } from './Legacy2009SpringPm0104Figures';
import { legacy2009SpringPm0508FigureRenderers } from './Legacy2009SpringPm0508Figures';
import { legacy2009SpringPm0913FigureRenderers } from './Legacy2009SpringPm0913Figures';

export const legacy2009SpringPmFigureRenderers = [
  ...legacy2009SpringPm2TableRenderers,
  ...legacy2009SpringPm0104FigureRenderers,
  ...legacy2009SpringPm0508FigureRenderers,
  ...legacy2009SpringPm0913FigureRenderers,
];
