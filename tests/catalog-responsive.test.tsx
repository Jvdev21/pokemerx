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
import type { Pokemon } from '@/types/pokemon';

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
