import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { PokemonCatalog } from '@/features/pokemon/pokemon-catalog';
import { loadCatalogPage } from '@/features/pokemon/catalog-data';
import { queryKeys } from '@/services/query-keys';
import type { Pokemon, PokemonType } from '@/types/pokemon';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
vi.mock('@/features/profile/preferences', () => ({
  usePreferences: () => ({ favorites: [], toggleFavorite: vi.fn() }),
}));
vi.mock('@/features/pokemon/catalog-data', async (original) => ({
  ...(await original<typeof import('@/features/pokemon/catalog-data')>()),
  loadCatalogPage: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/');
});

test('combina busca, geração e dois tipos; limita e remove tipos individualmente', async () => {
  const resource = (name: string, path = 'type/1') => ({
    name,
    url: `https://pokeapi.co/api/v2/${path}/`,
  });
  const rows = [
    { id: 4, name: 'charmander' },
    { id: 6, name: 'charizard' },
    { id: 663, name: 'talonflame' },
  ];
  vi.mocked(loadCatalogPage).mockImplementation(async (entries) =>
    entries.map((entry) => ({
      entry,
      pokemon: {
        id: entry.id,
        name: entry.name,
        species: resource(entry.name, `pokemon-species/${entry.id}`),
        is_default: true,
        types: [],
        height: 1,
        weight: 1,
        abilities: [],
        stats: [],
        sprites: { front_default: null },
      },
    })),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  client.setQueryData(
    queryKeys.catalogIndex(),
    rows.map(({ id, name }) => ({
      id,
      name,
      pokemonId: id,
      speciesName: name,
    })),
  );
  client.setQueryData(
    queryKeys.types(),
    ['fire', 'flying', 'dark', 'dark', 'shadow', 'unknown', 'stellar'].map(
      (name) => resource(name),
    ),
  );
  client.setQueryData(queryKeys.generations(), [
    resource('generation-i', 'generation/1'),
  ]);
  client.setQueryData(queryKeys.generation('generation-i'), {
    pokemon_species: rows
      .slice(0, 2)
      .map(({ id, name }) => resource(name, `pokemon-species/${id}`)),
  });
  for (const [type, ids] of [
    ['fire', [4, 6, 663]],
    ['flying', [6, 663]],
  ] as const) {
    client.setQueryData(queryKeys.type(type), {
      pokemon: ids.map((id) => ({
        slot: 1,
        pokemon: resource('pokemon', `pokemon/${id}`),
      })),
      damage_relations: {
        double_damage_to: [],
        half_damage_to: [],
        no_damage_to: [],
      },
    } satisfies Pick<PokemonType, 'pokemon' | 'damage_relations'>);
  }
  // Simula a leitura do App Router após cada mudança no histórico.
  window.history.replaceState(
    null,
    '',
    '/pokedex?q=char&type=fire&generation=generation-i',
  );
  const page = (
    <QueryClientProvider client={client}>
      <PokemonCatalog />
    </QueryClientProvider>
  );
  const { rerender } = render(page);
  rerender(
    <QueryClientProvider client={client}>
      <PokemonCatalog />
    </QueryClientProvider>,
  );
  const catalog = () =>
    rerender(
      <QueryClientProvider client={client}>
        <PokemonCatalog />
      </QueryClientProvider>,
    );
  await screen.findByRole('button', { name: /Ver detalhes de charmander/ });
  const typeSelector = screen.getByText('Tipos (1)');
  fireEvent.click(typeSelector);
  const typeMenu = typeSelector.closest('details');
  expect(typeMenu).toHaveAttribute('open');
  expect(screen.getByRole('checkbox', { name: 'Fogo' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Sombrio' })).toBeInTheDocument();
  expect(
    screen.queryByText(/^(Sombra|Desconhecido|Estelar|Tipo indefinido)$/),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Voador' }));
  catalog();
  expect(new URLSearchParams(location.search).getAll('type')).toEqual([
    'fire',
    'flying',
  ]);
  expect(screen.getByRole('checkbox', { name: 'Sombrio' })).toBeDisabled();
  fireEvent.keyDown(screen.getByRole('checkbox', { name: 'Voador' }), {
    key: 'Escape',
  });
  expect(typeSelector).toHaveFocus();
  expect(typeMenu).not.toHaveAttribute('open');
  await screen.findByRole('button', { name: /Ver detalhes de charizard/ });
  expect(
    screen.queryByRole('button', {
      name: /Ver detalhes de (charmander|talonflame)/,
    }),
  ).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', { name: 'Remover filtro Voador' }),
  );
  catalog();
  expect(
    await screen.findByRole('button', { name: /Ver detalhes de charmander/ }),
  ).toBeInTheDocument();
  expect(new URLSearchParams(location.search).getAll('type')).toEqual(['fire']);
  window.history.pushState(null, '', '/pokedex?q=004&type=fire&type=flying');
  catalog();
  expect(
    await screen.findByText(/Nenhum Pokémon corresponde/),
  ).toBeInTheDocument();
});

test('Pokédex preserva o primeiro resultado ao trocar de oito para quatro e mantém a URL', async () => {
  let mobile = false;
  let listener: (() => void) | undefined;
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      get matches() {
        return mobile;
      },
      addEventListener: (_event: string, callback: () => void) => {
        listener = callback;
      },
      removeEventListener: vi.fn(),
    })),
  );
  window.history.replaceState(null, '', '/pokedex?page=2');
  const entries = Array.from({ length: 20 }, (_, index) => ({
    id: index + 1,
    pokemonId: index + 1,
    name: `pokemon-${index + 1}`,
    speciesName: `pokemon-${index + 1}`,
  }));
  vi.mocked(loadCatalogPage).mockImplementation(async (items) =>
    items.map((entry) => ({
      entry,
      pokemon: {
        id: entry.id,
        name: entry.name,
        is_default: true,
        species: {
          name: entry.name,
          url: `https://pokeapi.co/api/v2/pokemon-species/${entry.id}/`,
        },
        types: [],
        height: 1,
        weight: 1,
        abilities: [],
        stats: [],
        sprites: { front_default: null },
      } satisfies Pokemon,
    })),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  client.setQueryData(queryKeys.catalogIndex(), entries);
  client.setQueryData(queryKeys.types(), []);
  client.setQueryData(queryKeys.generations(), []);
  render(
    <QueryClientProvider client={client}>
      <PokemonCatalog />
    </QueryClientProvider>,
  );
  await screen.findByRole('button', {
    name: 'Ver detalhes de pokemon-9, #009',
  });
  expect(
    screen.getAllByRole('button', { name: /Ver detalhes de pokemon-/ }),
  ).toHaveLength(8);
  act(() => {
    mobile = true;
    listener?.();
  });
  await waitFor(() => expect(window.location.search).toBe('?page=3'));
  await waitFor(() =>
    expect(
      screen.getAllByRole('button', { name: /Ver detalhes de pokemon-/ }),
    ).toHaveLength(4),
  );
  const card = screen.getByRole('button', {
    name: 'Ver detalhes de pokemon-9, #009',
  });
  card.focus();
  fireEvent.click(card);
  expect(
    await screen.findByRole('dialog', {
      name: 'Detalhes do Pokémon selecionado',
    }),
  ).toBeInTheDocument();
  expect(
    screen.getAllByRole('button', { name: /Ver detalhes de pokemon-/ }),
  ).toHaveLength(4);
  fireEvent.click(screen.getByRole('button', { name: 'Fechar detalhes' }));
  expect(card).toHaveFocus();
  expect(window.location.search).toBe('?page=3');
});
