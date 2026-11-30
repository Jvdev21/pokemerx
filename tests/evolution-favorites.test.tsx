import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { loadCatalogPage } from '@/features/pokemon/catalog-data';
import { PokemonDetailArea } from '@/features/pokemon/pokemon-detail-area';
import {
  PreferencesProvider,
  usePreferences,
} from '@/features/profile/preferences';
import { pokeApi } from '@/services/poke-api';
import type { EvolutionChain, Pokemon, PokemonSpecies } from '@/types/pokemon';

vi.mock('@/features/pokemon/catalog-data', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/pokemon/catalog-data')>()),
  loadCatalogPage: vi.fn(),
}));

function pokemon(id: number, speciesId: number, name: string): Pokemon {
  return {
    id,
    name,
    is_default: true,
    species: {
      name,
      url: `https://pokeapi.co/api/v2/pokemon-species/${speciesId}/`,
    },
    types: [],
    height: 1,
    weight: 1,
    abilities: [],
    stats: [],
    sprites: { front_default: null },
  };
}

const bulbasaur = pokemon(1, 1, 'bulbasaur');
const ivysaur = pokemon(10002, 2, 'ivysaur');
const species = (id: number): PokemonSpecies => ({
  id,
  name: id === 1 ? 'bulbasaur' : 'ivysaur',
  evolution_chain: { url: 'https://pokeapi.co/api/v2/evolution-chain/1/' },
  flavor_text_entries: [],
  varieties: [],
});
const chain: EvolutionChain = {
  id: 1,
  chain: {
    species: bulbasaur.species,
    evolution_details: [],
    evolves_to: [
      { species: ivysaur.species, evolution_details: [], evolves_to: [] },
    ],
  },
};

function Harness({ initialId = 1 }: { initialId?: number }) {
  const [selectedId, setSelectedId] = useState<number | null>(initialId);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { favorites } = usePreferences();
  return (
    <>
      <output data-testid="selected-id">{selectedId ?? 'nenhum'}</output>
      <output data-testid="favorites">{favorites.join(',')}</output>
      {selectedId !== null && (
        <PokemonDetailArea
          selectedId={selectedId}
          dialogRef={dialogRef}
          onSelectEvolution={setSelectedId}
          onDismiss={() => setSelectedId(null)}
        />
      )}
    </>
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

test.each([
  [
    [133, 'eevee'],
    [134, 'vaporeon'],
    [135, 'jolteon'],
    [136, 'flareon'],
  ],
  [
    [236, 'tyrogue'],
    [106, 'hitmonlee'],
    [107, 'hitmonchan'],
    [237, 'hitmontop'],
  ],
  [
    [265, 'wurmple'],
    [266, 'silcoon'],
    [268, 'cascoon'],
  ],
  [
    [280, 'ralts'],
    [281, 'kirlia'],
    [282, 'gardevoir'],
    [475, 'gallade'],
  ],
] satisfies [number, string][][])(
  'navega entre a raiz %j e os ramos sem fechar o modal',
  async (root, ...children) => {
    const [id, name] = root;
    const team = [root, ...children].map(([id, name]) => pokemon(id, id, name));
    const evolution = (
      member: Pokemon,
      evolves_to: EvolutionChain['chain'][] = [],
    ) => ({
      species: member.species,
      evolution_details: [],
      evolves_to,
    });
    const [first, ...branches] = team;
    const branchNodes = branches.map((member) => evolution(member));
    const evolvesTo =
      name === 'ralts'
        ? [{ ...branchNodes[0]!, evolves_to: branchNodes.slice(1) }]
        : branchNodes;
    vi.spyOn(pokeApi, 'speciesFromUrl').mockImplementation(async (url) => {
      const member = team.find(({ species }) => species.url === url)!;
      return { ...species(member.id), name: member.name };
    });
    vi.spyOn(pokeApi, 'evolutionChainFromUrl').mockResolvedValue({
      id: 1,
      chain: evolution(first!, evolvesTo),
    });
    vi.mocked(loadCatalogPage).mockImplementation(async (entries) =>
      entries.map((entry) => ({
        entry,
        pokemon: team.find(({ id }) => id === entry.id),
      })),
    );
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <PreferencesProvider>
          <Harness initialId={id} />
        </PreferencesProvider>
      </QueryClientProvider>,
    );
    const dialog = screen.getByRole('dialog');
    fireEvent.click(
      await within(dialog).findByRole('button', { name: 'Evolução' }),
    );
    for (const [, branch] of children) {
      fireEvent.click(
        await within(dialog).findByRole('button', { name: new RegExp(branch) }),
      );
      expect(
        await within(dialog).findByRole('button', {
          name: new RegExp(branch),
          current: true,
        }),
      ).toBeInTheDocument();
    }
    fireEvent.click(
      await within(dialog).findByRole('button', { name: new RegExp(name) }),
    );
    expect(
      await within(dialog).findByRole('button', {
        name: new RegExp(name),
        current: true,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBe(dialog);
  },
);

test('favorita espécie escolhida na evolução fora da página atual sem mudar a seleção', async () => {
  vi.mocked(loadCatalogPage).mockImplementation(async (entries) =>
    entries.map((entry) => ({
      entry,
      pokemon: entry.id === 1 ? bulbasaur : ivysaur,
    })),
  );
  vi.spyOn(pokeApi, 'speciesFromUrl').mockImplementation(async (url) =>
    species(url.includes('/1/') ? 1 : 2),
  );
  vi.spyOn(pokeApi, 'evolutionChainFromUrl').mockResolvedValue(chain);

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PreferencesProvider>
        <Harness />
      </PreferencesProvider>
    </QueryClientProvider>,
  );

  const panel = await screen.findByRole('dialog', {
    name: 'Detalhes do Pokémon selecionado',
  });
  fireEvent.click(
    await within(panel).findByRole('button', { name: 'Evolução' }),
  );
  fireEvent.click(
    await within(panel).findByRole('button', { name: /#002 ivysaur/i }),
  );

  await waitFor(() =>
    expect(
      within(panel).getByRole('heading', { name: 'ivysaur' }),
    ).toBeInTheDocument(),
  );
  expect(screen.getByTestId('selected-id')).toHaveTextContent('2');
  fireEvent.click(
    within(panel).getByRole('button', {
      name: 'Adicionar ivysaur aos favoritos',
    }),
  );
  expect(localStorage.getItem('pokemerx.favorites')).toBe('[2]');
  expect(screen.getByTestId('favorites')).toHaveTextContent('2');
  expect(screen.getByTestId('selected-id')).toHaveTextContent('2');

  fireEvent.click(
    within(panel).getByRole('button', {
      name: 'Remover ivysaur dos favoritos',
    }),
  );
  expect(localStorage.getItem('pokemerx.favorites')).toBe('[]');
  expect(screen.getByTestId('selected-id')).toHaveTextContent('2');

  fireEvent.click(
    within(panel).getByRole('button', { name: 'Fechar detalhes' }),
  );
  expect(screen.getByTestId('selected-id')).toHaveTextContent('nenhum');
  expect(
    screen.queryByRole('dialog', {
      name: 'Detalhes do Pokémon selecionado',
    }),
  ).not.toBeInTheDocument();
});
