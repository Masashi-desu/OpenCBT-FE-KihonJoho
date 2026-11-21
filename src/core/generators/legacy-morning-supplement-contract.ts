import type { GenerationDefinition } from './definition';
import { legacyMorningSupplements } from './legacy-morning-supplements';

export type LegacyMorningSupplement = {
  scope: string;
  definitions: readonly GenerationDefinition[];
};

const collectionByScope: Readonly<Record<string, string>> = {
  '2016-spring-am': '2016h28h-fe-am',
  '2016-autumn-am': '2016h28a-fe-am',
  '2017-spring-am': '2017h29h-fe-am',
  '2017-autumn-am': '2017h29a-fe-am',
  '2018-spring-am': '2018h30h-fe-am',
  '2018-autumn-am': '2018h30a-fe-am',
  '2019-spring-am': '2019h31h-fe-am',
  '2019-autumn-am': '2019r01a-fe-am',
};

const reviewedSupplements = new Map<string, readonly GenerationDefinition[]>();
for (const { scope, definitions } of legacyMorningSupplements) {
  const collection = collectionByScope[scope];
  if (!collection || reviewedSupplements.has(scope) || !definitions.length ||
      definitions.some(definition => definition.source.replace(/-\d+$/, '') !== collection))
    throw Error('MORNING_REGISTRY_SCOPE: ' + scope);
  reviewedSupplements.set(scope, definitions);
}

export const legacyMorningSupplementDefinitions = [...reviewedSupplements]
  .flatMap(([scope, definitions]) => scope.startsWith('2016-') ? [] : definitions);
export const legacy2016SpringMorningSupplementDefinitions = reviewedSupplements.get('2016-spring-am') ?? [];
export const legacy2016AutumnMorningSupplementDefinitions = reviewedSupplements.get('2016-autumn-am') ?? [];
