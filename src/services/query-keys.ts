export const queryKeys = {
  arenaStarts: () => ['arena', 'start'] as const,
  arenaStart: (teamIds: number[], difficulty: string, attempt: number) =>
    ['arena', 'start', teamIds, difficulty, attempt] as const,
  catalogIndex: () => ['pokemon', 'catalog-index'] as const,
  catalogPage: (ids: number[]) => ['pokemon', 'catalog-page', ids] as const,
  pokemon: (idOrName: string | number) =>
    ['pokemon', 'detail', idOrName] as const,
  selectedSpecies: (id: number | null) =>
    ['pokemon', 'selected-species', id] as const,
  species: (idOrName: string | number) => ['species', idOrName] as const,
  evolutionChain: (id: number) => ['evolution-chain', id] as const,
  evolutionChainUrl: (url: string) => ['evolution-chain', url] as const,
  move: (url: string) => ['move', url] as const,
  versionGroup: (name: string) => ['version-group', name] as const,
  pokedex: (name: string) => ['pokedex', name] as const,
  types: () => ['types'] as const,
  type: (idOrName: string | number) => ['type', idOrName] as const,
  generations: () => ['generations'] as const,
  generation: (idOrName: string | number) => ['generation', idOrName] as const,
};
