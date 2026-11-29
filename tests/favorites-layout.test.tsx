import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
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
  vi.unstubAllGlobals();
});

test('favoritos vazios não selecionam Pokémon nem exibem paginação', async () => {
  setup([]);
  expect(await screen.findByText(/Sua coleção está vazia/)).toBeInTheDocument();
  expect(loadCatalogIndex).not.toHaveBeenCalled();
  expect(
    screen.queryByRole('dialog', { name: /Detalhes do Pokémon/ }),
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
    screen.queryByRole('dialog', { name: /Detalhes do Pokémon/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('navigation', { name: 'Paginação dos favoritos' }),
  ).not.toBeInTheDocument();

  card.focus();
  fireEvent.click(card);
  const panel = await screen.findByRole('dialog', {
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
  expect(screen.getByRole('link', { name: 'Explorar Pokédex' })).toHaveFocus();
  expect(
    screen.queryByRole('dialog', { name: /Detalhes do Pokémon/ }),
  ).not.toBeInTheDocument();
});

test('modal mantém as abas e devolve o foco ao card após Escape', async () => {
  setup([1, 2, 3]);
  const card = await screen.findByRole('button', {
    name: 'Ver detalhes de pokemon-1, #001',
  });
  card.focus();
  fireEvent.click(card);
  const dialog = await screen.findByRole('dialog', {
    name: 'Detalhes do Pokémon selecionado',
  });
  await within(dialog).findByRole('button', { name: 'Ataques' });
  for (const name of ['Resumo', 'Atributos', 'Evolução', 'Ataques']) {
    expect(within(dialog).getByRole('button', { name })).toBeInTheDocument();
  }
  fireEvent.keyDown(dialog, { key: 'Escape' });
  expect(
    screen.queryByRole('dialog', { name: 'Detalhes do Pokémon selecionado' }),
  ).not.toBeInTheDocument();
  expect(card).toHaveFocus();
});

test('17 favoritos aparecem juntos no desktop sem paginação', async () => {
  setup(Array.from({ length: 17 }, (_, index) => index + 1));
  await screen.findByRole('button', {
    name: 'Ver detalhes de pokemon-1, #001',
  });
  expect(
    screen.getAllByRole('button', { name: /Ver detalhes de pokemon-/ }),
  ).toHaveLength(17);
  expect(
    screen.queryByRole('navigation', { name: 'Paginação dos favoritos' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('dialog', { name: /Detalhes do Pokémon/ }),
  ).not.toBeInTheDocument();
});

test('favoritos paginam somente após 24 itens no desktop', async () => {
  setup(Array.from({ length: 25 }, (_, index) => index + 1));
  await screen.findByRole('button', {
    name: 'Ver detalhes de pokemon-1, #001',
  });
  expect(
    screen.getAllByRole('button', { name: /Ver detalhes de pokemon-/ }),
  ).toHaveLength(24);
  expect(
    screen.getByRole('navigation', { name: 'Paginação dos favoritos' }),
  ).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', { name: 'Próxima página de favoritos' }),
  );
  await screen.findByRole('button', {
    name: 'Ver detalhes de pokemon-25, #025',
  });
  expect(
    screen.getAllByRole('button', { name: /Ver detalhes de pokemon-/ }),
  ).toHaveLength(1);
});

test('favoritos mostram quatro por página no celular e preservam o item ao redimensionar', async () => {
  let mobile = true;
  const listeners = new Set<() => void>();
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      get matches() {
        return query === '(max-width: 600px)' && mobile;
      },
      addEventListener: (_event: string, listener: () => void) => {
        if (query === '(max-width: 600px)') listeners.add(listener);
      },
      removeEventListener: (_event: string, listener: () => void) =>
        listeners.delete(listener),
    })),
  );
  setup(Array.from({ length: 25 }, (_, index) => index + 1));
  await screen.findByRole('button', {
    name: 'Ver detalhes de pokemon-1, #001',
  });
  expect(
    screen.getAllByRole('button', { name: /Ver detalhes de pokemon-/ }),
  ).toHaveLength(4);
  fireEvent.click(
    screen.getByRole('button', { name: 'Próxima página de favoritos' }),
  );
  await screen.findByRole('button', {
    name: 'Ver detalhes de pokemon-5, #005',
  });
  act(() => {
    mobile = false;
    listeners.forEach((listener) => listener());
  });
  expect(
    await screen.findByRole('button', {
      name: 'Ver detalhes de pokemon-5, #005',
    }),
  ).toBeInTheDocument();
  expect(
    screen.getAllByRole('button', { name: /Ver detalhes de pokemon-/ }),
  ).toHaveLength(24);
  fireEvent.click(
    screen.getByRole('button', { name: 'Próxima página de favoritos' }),
  );
  await screen.findByRole('button', {
    name: 'Ver detalhes de pokemon-25, #025',
  });
  act(() => {
    mobile = true;
    listeners.forEach((listener) => listener());
  });
  expect(
    await screen.findByRole('button', {
      name: 'Ver detalhes de pokemon-25, #025',
    }),
  ).toBeInTheDocument();
  expect(screen.getByText('7 / 7')).toBeInTheDocument();
});
