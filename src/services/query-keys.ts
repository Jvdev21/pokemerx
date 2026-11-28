export const queryKeys = {
  catalogIndex: () => ['pokemon', 'catalog-index'] as const,
  catalogPage: (ids: number[]) => ['pokemon', 'catalog-page', ids] as const,
  pokemon: (idOrName: string | number) =>
    ['pokemon', 'detail', idOrName] as const,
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
