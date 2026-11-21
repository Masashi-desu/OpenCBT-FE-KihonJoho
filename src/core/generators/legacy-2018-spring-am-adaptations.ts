import type { GenerationDefinition } from './definition';
import { legacy2018SpringAm39Definition } from './legacy-2018-spring-am-39';
import { legacy2018SpringAm47Definition } from './legacy-2018-spring-am-47';
import { legacy2018SpringAm62Definition } from './legacy-2018-spring-am-62';

export const legacy2018SpringAmAdaptations: readonly GenerationDefinition[] = [
  legacy2018SpringAm39Definition,
  legacy2018SpringAm47Definition,
  legacy2018SpringAm62Definition,
];
