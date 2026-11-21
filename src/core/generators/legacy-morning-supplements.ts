import type { LegacyMorningSupplement } from './legacy-morning-supplement-contract';
import { legacy2019AutumnAmAdaptations } from './legacy-2019-autumn-am-adaptations';

export const legacyMorningSupplements: readonly LegacyMorningSupplement[] = [
  { scope: '2019-autumn-am', definitions: legacy2019AutumnAmAdaptations },
];
