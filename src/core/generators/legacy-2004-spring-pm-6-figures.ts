import type { BookletFigureDefinition } from '../booklet-figure-extension-contract';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';

export const circleSchematic: BookletFigureDefinition = {
  profile: 'legacy-2004-spring-pm-6-enclosing-circle',
  domain: [[0,0]],
  validate(values) { selectCase(values, 1); },
  alt() { return '原点を基準にしたx軸とy軸に対し，中心(cx, cy)，半径rの円が四つの点(x1, y1)〜(x4, y4)を全て含む。円周上の点も含める。'; },
};
