import type { LegacyMorningSupplement } from './legacy-morning-supplement-contract';
import { legacy2018AutumnAmAdaptations } from './legacy-2018-autumn-am-adaptations';
import { legacy2018SpringAmAdaptations } from './legacy-2018-spring-am-adaptations';
import { legacy2019AutumnAmAdaptations } from './legacy-2019-autumn-am-adaptations';
import { legacy2019SpringAmAdaptations } from './legacy-2019-spring-am-adaptations';
import { legacy2017SpringAmAdaptations } from './legacy-2017-spring-am-adaptations';
import { legacy2017AutumnAmAdaptations } from './legacy-2017-autumn-am-adaptations';
import { legacy2016SpringAmAdaptations } from './legacy-2016-spring-am-adaptations';

import { legacy2016AutumnAmAdaptations } from './legacy-2016-autumn-am-adaptations';

export const legacyMorningSupplements: readonly LegacyMorningSupplement[] = [
  { scope: '2019-autumn-am', definitions: legacy2019AutumnAmAdaptations },
  { scope: '2018-spring-am', definitions: legacy2018SpringAmAdaptations },
  { scope: '2019-spring-am', definitions: legacy2019SpringAmAdaptations },
  { scope: '2018-autumn-am', definitions: legacy2018AutumnAmAdaptations },
  { scope: '2017-spring-am', definitions: legacy2017SpringAmAdaptations },
  { scope: '2017-autumn-am', definitions: legacy2017AutumnAmAdaptations },
  { scope: '2016-spring-am', definitions: legacy2016SpringAmAdaptations },
  { scope: '2016-autumn-am', definitions: legacy2016AutumnAmAdaptations },
];
