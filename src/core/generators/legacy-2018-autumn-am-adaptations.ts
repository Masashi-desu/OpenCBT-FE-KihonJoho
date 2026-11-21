import type { GenerationDefinition } from './definition';
import { legacy2018AutumnAm39Definition } from './legacy-2018-autumn-am-39';
import { legacy2018AutumnAm65Definition } from './legacy-2018-autumn-am-65';

export const legacy2018AutumnAmAdaptations: readonly GenerationDefinition[] = [
  legacy2018AutumnAm39Definition,
  legacy2018AutumnAm65Definition,
];
