import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import FavoritesPage from '@/app/favorites/page';
import {
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import { PreferencesProvider } from '@/features/profile/preferences';
import { pokeApi } from '@/services/poke-api';
import type { Pokemon, PokemonSpecies } from '@/types/pokemon';

vi.mock('@/features/pokemon/catalog-data', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/pokemon/catalog-data')>()),
  loadCatalogIndex: vi.fn(),
  loadCatalogPage: vi.fn(),
}));

function setup(ids: number[]) {
  localStorage.setItem('pokemerx.favorites', JSON.stringify(ids));
  vi.mocked(loadCatalogIndex).mockResolvedValue(
    ids.map((id) => ({
      id,
      pokemonId: id,
      name: `pokemon-${id}`,
      speciesName: `pokemon-${id}`,
    })),
  );
  vi.mocked(loadCatalogPage).mockImplementation(async (entries) =>
    entries.map((entry) => ({
      entry,
      pokemon: {
        id: entry.id,
        name: `pokemon-${entry.id}`,
        is_default: true,
        species: {
          name: `pokemon-${entry.id}`,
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
  vi.spyOn(pokeApi, 'speciesFromUrl').mockResolvedValue({
    id: 1,
    name: 'pokemon-1',
    evolution_chain: null,
    flavor_text_entries: [],
    varieties: [],
  } satisfies PokemonSpecies);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PreferencesProvider>
        <FavoritesPage />
      </PreferencesProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

test('favoritos vazios não selecionam Pokémon nem exibem paginação', async () => {
  setup([]);
  expect(await screen.findByText(/Sua coleção está vazia/)).toBeInTheDocument();
  expect(loadCatalogIndex).not.toHaveBeenCalled();
  expect(
    screen.queryByRole('complementary', { name: /Detalhes do Pokémon/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('navigation', { name: 'Paginação dos favoritos' }),
  ).not.toBeInTheDocument();
});

test('um favorito mantém a ficha fechada até a seleção e permite fechá-la', async () => {
  setup([1]);
  const card = await screen.findByRole('button', {
    name: /Ver detalhes de pokemon-1/,
  });
  expect(
    screen.queryByRole('complementary', { name: /Detalhes do Pokémon/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('navigation', { name: 'Paginação dos favoritos' }),
  ).not.toBeInTheDocument();

  fireEvent.click(card);
  const panel = await screen.findByRole('complementary', {
    name: /Detalhes do Pokémon/,
  });
  await waitFor(() =>
    expect(panel.querySelector('.detail-content')).toBeInTheDocument(),
  );
  fireEvent.click(
    within(panel).getByRole('button', {
      name: 'Remover pokemon-1 dos favoritos',
    }),
  );
  expect(localStorage.getItem('pokemerx.favorites')).toBe('[]');
  expect(await screen.findByText(/Sua coleção está vazia/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Fechar detalhes' }));
  expect(
    screen.queryByRole('complementary', { name: /Detalhes do Pokémon/ }),
  ).not.toBeInTheDocument();
});

test('vários favoritos exibem sprites compactos e paginação quando há outra página', async () => {
  setup(Array.from({ length: 19 }, (_, index) => index + 1));
  await screen.findByRole('button', {
    name: 'Ver detalhes de pokemon-1, #001',
  });
  expect(
    screen.getAllByRole('button', { name: /Ver detalhes de pokemon-/ }),
  ).toHaveLength(18);
  expect(
    screen.getByRole('navigation', { name: 'Paginação dos favoritos' }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('complementary', { name: /Detalhes do Pokémon/ }),
  ).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', { name: 'Próxima página de favoritos' }),
  );
  await screen.findByRole('button', {
    name: 'Ver detalhes de pokemon-19, #019',
  });
  expect(
    screen.getAllByRole('button', { name: /Ver detalhes de pokemon-/ }),
  ).toHaveLength(1);
});
