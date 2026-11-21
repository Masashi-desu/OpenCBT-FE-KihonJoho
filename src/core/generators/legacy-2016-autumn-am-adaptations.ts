import type { GenerationDefinition } from './definition';
import { legacy2016AutumnAm55Definition } from './legacy-2016-autumn-am-55';
import { legacy2016AutumnAm56Definition } from './legacy-2016-autumn-am-56';

export const legacy2016AutumnAmAdaptations: readonly GenerationDefinition[] = [
  legacy2016AutumnAm55Definition,
  legacy2016AutumnAm56Definition,
];
