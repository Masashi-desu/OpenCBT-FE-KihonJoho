import type { GenerationDefinition } from './definition';
import { legacy2019SpringAm41Definition } from './legacy-2019-spring-am-41';
import { legacy2019SpringAm51Definition } from './legacy-2019-spring-am-51';
import { legacy2019SpringAm67Definition } from './legacy-2019-spring-am-67';

export const legacy2019SpringAmAdaptations: readonly GenerationDefinition[] = [
  legacy2019SpringAm41Definition,
  legacy2019SpringAm51Definition,
  legacy2019SpringAm67Definition,
];
