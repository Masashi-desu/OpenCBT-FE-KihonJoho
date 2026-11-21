import type { GenerationDefinition } from './definition';
import { legacy2016SpringAm46Definition } from './legacy-2016-spring-am-46';
import { legacy2016SpringAm56Definition } from './legacy-2016-spring-am-56';

export const legacy2016SpringAmAdaptations: readonly GenerationDefinition[] = [
  legacy2016SpringAm46Definition,
  legacy2016SpringAm56Definition,
];
