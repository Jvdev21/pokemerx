import type { QueryClient } from '@tanstack/react-query';
import { POKE_API_BASE_URL } from '@/constants/api';
import {
  listAllPokeApiResources,
  PokeApiError,
  pokeApi,
} from '@/services/poke-api';
import { queryKeys } from '@/services/query-keys';
import type { NamedApiResource, Pokemon } from '@/types/pokemon';

export interface CatalogEntry {
  id: number;
  name: string;
  speciesName: string;
  pokemonId: number;
}

export interface CatalogPageItem {
  entry: CatalogEntry;
  pokemon?: Pokemon;
  error?: Error;
}

export function getResourceId(
  url: string,
  resource: 'pokemon' | 'pokemon-species',
) {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new PokeApiError('A PokéAPI retornou uma referência inválida.');
  }
  const expected = new URL(POKE_API_BASE_URL);
  const match = parsed.pathname.match(
    resource === 'pokemon'
      ? /^\/api\/v2\/pokemon\/(\d+)\/$/
      : /^\/api\/v2\/pokemon-species\/(\d+)\/$/,
  );

  if (parsed.origin !== expected.origin || !match) {
    throw new PokeApiError('A PokéAPI retornou uma referência inválida.');
  }
  const id = Number(match[1]);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new PokeApiError('A PokéAPI retornou um identificador inválido.');
  }
  return id;
}

export async function loadCatalogIndex(
  signal?: AbortSignal,
): Promise<CatalogEntry[]> {
  const [species, pokemon] = await Promise.all([
    listAllPokeApiResources('pokemon-species', signal),
    listAllPokeApiResources('pokemon', signal),
  ]);
  const pokemonById = new Map(
    pokemon.map(({ name, url }) => [getResourceId(url, 'pokemon'), name]),
  );

  return species
    .map(({ name: speciesName, url }) => {
      const id = getResourceId(url, 'pokemon-species');
      const name = pokemonById.get(id);
      if (!name) {
        throw new PokeApiError(
          'A PokéAPI não retornou a variedade padrão de uma espécie.',
        );
      }
      return { id, name, speciesName, pokemonId: id };
    })
    .sort((a, b) => a.id - b.id);
}

export function getPokemonTypeIds(resources: { pokemon: NamedApiResource }[]) {
  return new Set(
    resources.map(({ pokemon }) => getResourceId(pokemon.url, 'pokemon')),
  );
}

export function getGenerationSpeciesIds(resources: NamedApiResource[]) {
  return new Set(
    resources.map(({ url }) => getResourceId(url, 'pokemon-species')),
  );
}

export async function loadCatalogPage(
  entries: CatalogEntry[],
  client: QueryClient,
  signal?: AbortSignal,
): Promise<CatalogPageItem[]> {
  const items: CatalogPageItem[] = new Array(entries.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < entries.length) {
      if (signal?.aborted)
        throw new DOMException('Consulta cancelada.', 'AbortError');
      const index = nextIndex++;
      const entry = entries[index];
      if (!entry) continue;

      try {
        const pokemon = await client.fetchQuery({
          queryKey: queryKeys.pokemon(entry.pokemonId),
          queryFn: async ({ signal: itemSignal }) => {
            const requestSignal = signal
              ? AbortSignal.any([signal, itemSignal])
              : itemSignal;
            let candidate = await pokeApi.pokemon(
              entry.pokemonId,
              requestSignal,
            );
            if (!candidate.is_default) {
              const species = await pokeApi.speciesFromUrl(
                candidate.species.url,
                requestSignal,
              );
              const variety = species.varieties.find(
                ({ is_default }) => is_default,
              );
              if (!variety) {
                throw new PokeApiError(
                  'Espécie sem variedade padrão na PokéAPI.',
                );
              }
              candidate = await pokeApi.pokemon(
                getResourceId(variety.pokemon.url, 'pokemon'),
                requestSignal,
              );
            }
            if (typeof candidate.name !== 'string' || !candidate.name.trim()) {
              throw new PokeApiError(
                'A PokéAPI não retornou o nome do Pokémon.',
              );
            }
            return candidate;
          },
        });
        if (signal?.aborted)
          throw new DOMException('Consulta cancelada.', 'AbortError');
        if (
          getResourceId(pokemon.species.url, 'pokemon-species') !== entry.id
        ) {
          throw new PokeApiError(
            'O Pokémon retornado não corresponde à espécie.',
          );
        }
        items[index] = { entry, pokemon };
      } catch (error) {
        if (
          signal?.aborted ||
          (error instanceof Error && error.name === 'AbortError')
        )
          throw error;
        items[index] = {
          entry,
          error:
            error instanceof Error
              ? error
              : new PokeApiError('Falha ao carregar Pokémon.'),
        };
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(4, entries.length) }, worker),
  );
  return items;
}
