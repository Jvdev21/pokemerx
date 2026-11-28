import { POKE_API_BASE_URL } from '@/constants/api';
import type {
  ApiList,
  EvolutionChain,
  Generation,
  Move,
  NamedApiResource,
  Pokemon,
  PokemonSpecies,
  PokemonType,
  Pokedex,
  VersionGroup,
} from '@/types/pokemon';

export class PokeApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'PokeApiError';
  }
}

export async function requestPokeApi<T>(
  path: string,
  signal?: AbortSignal,
): Promise<T> {
  const url = new URL(path, POKE_API_BASE_URL);

  if (!url.href.startsWith(POKE_API_BASE_URL)) {
    throw new PokeApiError('Endereço da API inválido.');
  }

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new PokeApiError('Não foi possível conectar à PokéAPI.');
  }

  if (!response.ok) {
    throw new PokeApiError(
      response.status === 404
        ? 'Recurso não encontrado na PokéAPI.'
        : 'A PokéAPI não conseguiu responder. Tente novamente.',
      response.status,
    );
  }

  try {
    return (await response.json()) as T;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new PokeApiError('A PokéAPI retornou uma resposta inválida.');
  }
}

export type ListResource =
  'pokemon' | 'pokemon-species' | 'type' | 'generation';

export async function listAllPokeApiResources(
  resource: ListResource,
  signal?: AbortSignal,
): Promise<NamedApiResource[]> {
  const first = await requestPokeApi<ApiList<NamedApiResource>>(
    `${resource}/?limit=1`,
    signal,
  );

  if (!Number.isSafeInteger(first.count) || first.count < 0) {
    throw new PokeApiError('A PokéAPI retornou um total inválido.');
  }
  if (first.count === 0) return [];

  const full = await requestPokeApi<ApiList<NamedApiResource>>(
    `${resource}/?limit=${first.count}`,
    signal,
  );
  if (!Array.isArray(full.results) || full.results.length !== full.count) {
    throw new PokeApiError('A lista da PokéAPI veio incompleta.');
  }

  return full.results;
}

const resourcePath = (resource: string, idOrName: string | number) =>
  `${resource}/${encodeURIComponent(String(idOrName))}/`;

export const pokeApi = {
  pokemon: (idOrName: string | number, signal?: AbortSignal) =>
    requestPokeApi<Pokemon>(resourcePath('pokemon', idOrName), signal),
  species: (idOrName: string | number, signal?: AbortSignal) =>
    requestPokeApi<PokemonSpecies>(
      resourcePath('pokemon-species', idOrName),
      signal,
    ),
  speciesFromUrl: (url: string, signal?: AbortSignal) =>
    requestPokeApi<PokemonSpecies>(url, signal),
  evolutionChain: (id: number, signal?: AbortSignal) =>
    requestPokeApi<EvolutionChain>(resourcePath('evolution-chain', id), signal),
  evolutionChainFromUrl: (url: string, signal?: AbortSignal) =>
    requestPokeApi<EvolutionChain>(url, signal),
  type: (idOrName: string | number, signal?: AbortSignal) =>
    requestPokeApi<PokemonType>(resourcePath('type', idOrName), signal),
  generation: (idOrName: string | number, signal?: AbortSignal) =>
    requestPokeApi<Generation>(resourcePath('generation', idOrName), signal),
  moveFromUrl: (url: string, signal?: AbortSignal) =>
    requestPokeApi<Move>(url, signal),
  versionGroup: (name: string, signal?: AbortSignal) =>
    requestPokeApi<VersionGroup>(resourcePath('version-group', name), signal),
  pokedex: (name: string, signal?: AbortSignal) =>
    requestPokeApi<Pokedex>(resourcePath('pokedex', name), signal),
};
