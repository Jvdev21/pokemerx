import { QueryClient } from '@tanstack/react-query';
import { afterEach, expect, test, vi } from 'vitest';
import {
  getResourceId,
  loadCatalogIndex,
  loadCatalogPage,
  type CatalogEntry,
} from '@/features/pokemon/catalog-data';
import { pokeApi } from '@/services/poke-api';
import type { Pokemon, PokemonSpecies } from '@/types/pokemon';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('monta o índice completo com listas REST e preserva o nome da variedade padrão', async () => {
  const fetchMock = vi.fn(async (input: URL) => {
    const species = input.pathname.includes('pokemon-species');
    const results = species
      ? [
          {
            name: 'bulbasaur',
            url: 'https://pokeapi.co/api/v2/pokemon-species/1/',
          },
          {
            name: 'deoxys',
            url: 'https://pokeapi.co/api/v2/pokemon-species/386/',
          },
        ]
      : [
          { name: 'bulbasaur', url: 'https://pokeapi.co/api/v2/pokemon/1/' },
          {
            name: 'deoxys-normal',
            url: 'https://pokeapi.co/api/v2/pokemon/386/',
          },
        ];
    return {
      ok: true,
      json: async () => ({
        count: 2,
        results:
          input.searchParams.get('limit') === '1'
            ? results.slice(0, 1)
            : results,
      }),
    };
  });
  vi.stubGlobal('fetch', fetchMock);

  const index = await loadCatalogIndex();

  expect(index.map(({ id, name }) => [id, name])).toEqual([
    [1, 'bulbasaur'],
    [386, 'deoxys-normal'],
  ]);
  expect(fetchMock).toHaveBeenCalledTimes(4);
  expect(
    fetchMock.mock.calls.every(([url]) => url.pathname.includes('pokemon')),
  ).toBe(true);
});

test('valida IDs extraídos de URLs da PokéAPI', () => {
  expect(
    getResourceId('https://pokeapi.co/api/v2/pokemon/413/', 'pokemon'),
  ).toBe(413);
  expect(() =>
    getResourceId('https://example.com/api/v2/pokemon/413/', 'pokemon'),
  ).toThrow();
  expect(() =>
    getResourceId('https://pokeapi.co/api/v2/type/1/', 'pokemon'),
  ).toThrow();
});

test('limita a quatro requisições simultâneas para a página', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 300_000 } },
  });
  let active = 0;
  let maximum = 0;
  vi.spyOn(pokeApi, 'pokemon').mockImplementation(async (id) => {
    active++;
    maximum = Math.max(maximum, active);
    await Promise.resolve();
    active--;
    return {
      id: Number(id),
      name: `pokemon-${id}`,
      is_default: true,
      species: {
        name: `pokemon-${id}`,
        url: `https://pokeapi.co/api/v2/pokemon-species/${id}/`,
      },
    } as Pokemon;
  });
  const entries: CatalogEntry[] = Array.from({ length: 8 }, (_, index) => ({
    id: index + 1,
    pokemonId: index + 1,
    name: `pokemon-${index + 1}`,
    speciesName: `pokemon-${index + 1}`,
  }));

  const result = await loadCatalogPage(entries, client);

  expect(result).toHaveLength(8);
  expect(result.every(({ pokemon }) => Boolean(pokemon))).toBe(true);
  expect(maximum).toBe(4);
  await loadCatalogPage(entries.slice(0, 4), client);
  expect(pokeApi.pokemon).toHaveBeenCalledTimes(8);
});

test('cancela a requisição interna quando a página deixa de ser necessária', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const controller = new AbortController();
  let requestStarted = () => {};
  const started = new Promise<void>((resolve) => {
    requestStarted = resolve;
  });
  let requestSignal: AbortSignal | undefined;
  vi.spyOn(pokeApi, 'pokemon').mockImplementation(async (_id, signal) => {
    requestSignal = signal;
    requestStarted();
    return new Promise<Pokemon>((_resolve, reject) => {
      signal?.addEventListener('abort', () => {
        reject(new DOMException('Consulta cancelada.', 'AbortError'));
      });
    });
  });

  const page = loadCatalogPage(
    [{ id: 1, pokemonId: 1, name: 'bulbasaur', speciesName: 'bulbasaur' }],
    client,
    controller.signal,
  );
  await started;
  controller.abort();

  await expect(page).rejects.toMatchObject({ name: 'AbortError' });
  expect(requestSignal?.aborted).toBe(true);
});

test('não exibe nem armazena nome vazio e permite tentar a consulta novamente', async () => {
  const entry = {
    id: 1,
    pokemonId: 1,
    name: 'bulbasaur',
    speciesName: 'bulbasaur',
  };
  const species = {
    name: entry.name,
    url: 'https://pokeapi.co/api/v2/pokemon-species/1/',
  };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  vi.spyOn(pokeApi, 'pokemon')
    .mockResolvedValueOnce({
      id: 1,
      is_default: true,
      species,
      name: '',
    } as Pokemon)
    .mockResolvedValueOnce({
      id: 1,
      is_default: true,
      species,
      name: 'bulbasaur',
    } as Pokemon);

  const [failed] = await loadCatalogPage([entry], client);
  expect(failed).toMatchObject({
    error: { message: 'A PokéAPI não retornou o nome do Pokémon.' },
  });
  const [retried] = await loadCatalogPage([entry], client);
  expect(retried?.pokemon?.name).toBe('bulbasaur');
});

test('resolve a variedade padrão se o ID da espécie apontar para outra forma', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const speciesUrl = 'https://pokeapi.co/api/v2/pokemon-species/413/';
  vi.spyOn(pokeApi, 'pokemon').mockImplementation(
    async (id) =>
      ({
        id: Number(id),
        name: id === 413 ? 'wormadam-sandy' : 'wormadam-plant',
        is_default: id !== 413,
        species: { name: 'wormadam', url: speciesUrl },
      }) as Pokemon,
  );
  vi.spyOn(pokeApi, 'speciesFromUrl').mockResolvedValue({
    varieties: [
      {
        is_default: true,
        pokemon: {
          name: 'wormadam-plant',
          url: 'https://pokeapi.co/api/v2/pokemon/10001/',
        },
      },
    ],
  } as PokemonSpecies);

  const result = await loadCatalogPage(
    [{ id: 413, pokemonId: 413, name: 'wormadam', speciesName: 'wormadam' }],
    client,
  );

  expect(result[0]?.pokemon?.name).toBe('wormadam-plant');
  expect(pokeApi.pokemon).toHaveBeenCalledTimes(2);
  expect(pokeApi.speciesFromUrl).toHaveBeenCalledWith(
    speciesUrl,
    expect.any(AbortSignal),
  );
});
