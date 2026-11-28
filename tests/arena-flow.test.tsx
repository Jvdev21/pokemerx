import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Arena, parseArenaProgress } from '@/features/arena/arena';
import { prepareBattle } from '@/features/arena/arena-data';
import { createBattleState } from '@/features/arena/battle-engine';
import {
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import { PreferencesProvider } from '@/features/profile/preferences';
import type { Move, Pokemon, PokemonType } from '@/types/pokemon';

vi.mock('@/features/pokemon/catalog-data', async (original) => ({
  ...(await original<typeof import('@/features/pokemon/catalog-data')>()),
  loadCatalogIndex: vi.fn(),
  loadCatalogPage: vi.fn(),
}));
vi.mock('@/features/arena/arena-data', async (original) => ({
  ...(await original<typeof import('@/features/arena/arena-data')>()),
  prepareBattle: vi.fn(),
}));

const resource = (name: string) => ({
  name,
  url: `https://pokeapi.co/api/v2/${name}/`,
});
const pokemon = (id: number, name: string): Pokemon => ({
  id,
  name,
  is_default: true,
  species: resource(name),
  types: [{ slot: 1, type: resource('fire') }],
  height: 10,
  weight: 100,
  abilities: [],
  stats: [
    'hp',
    'attack',
    'defense',
    'special-attack',
    'special-defense',
    'speed',
  ].map((stat) => ({ stat: resource(stat), base_stat: 80 })),
  moves: [
    {
      move: resource('flame'),
      version_group_details: [
        {
          level_learned_at: 10,
          move_learn_method: resource('level-up'),
          version_group: resource('red-blue'),
        },
      ],
    },
  ],
  sprites: { front_default: null },
});
const move: Move = {
  id: 1,
  name: 'flame',
  accuracy: 100,
  power: 60,
  pp: 10,
  type: resource('fire'),
  damage_class: resource('special'),
};
const fire: PokemonType = {
  id: 10,
  name: 'fire',
  pokemon: [],
  damage_relations: {
    double_damage_to: [],
    half_damage_to: [],
    no_damage_to: [],
  },
};

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

test('forma equipe de três favoritos, bloqueia equipe incompleta e inicia batalha', async () => {
  const players = [
    pokemon(1, 'alpha'),
    pokemon(2, 'beta'),
    pokemon(3, 'gamma'),
  ];
  const opponents = [
    pokemon(4, 'delta'),
    pokemon(5, 'epsilon'),
    pokemon(6, 'zeta'),
  ];
  localStorage.setItem('pokemerx.favorites', '[1,2,3]');
  vi.mocked(loadCatalogIndex).mockResolvedValue(
    players.map(({ id, name }) => ({
      id,
      pokemonId: id,
      name,
      speciesName: name,
    })),
  );
  vi.mocked(loadCatalogPage).mockImplementation(async (entries) =>
    entries.map((entry) => ({
      entry,
      pokemon: players.find(({ id }) => id === entry.id),
    })),
  );
  vi.mocked(prepareBattle).mockResolvedValue({
    state: createBattleState(
      players.map((pokemon) => ({ pokemon, moves: [move] })),
      opponents.map((pokemon) => ({ pokemon, moves: [move] })),
    ),
    relations: { fire },
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PreferencesProvider>
        <Arena />
      </PreferencesProvider>
    </QueryClientProvider>,
  );

  const start = await screen.findByRole('button', { name: 'Iniciar batalha' });
  expect(start).toBeDisabled();
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Adicionar alpha à equipe, #001',
    }),
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Adicionar beta à equipe, #002' }),
  );
  expect(start).toBeDisabled();
  fireEvent.click(
    screen.getByRole('button', { name: 'Adicionar gamma à equipe, #003' }),
  );
  await waitFor(() => expect(start).toBeEnabled());
  expect(screen.getByText('(3/3)')).toBeInTheDocument();
  fireEvent.click(start);
  expect(
    await screen.findByText('A batalha começou! Escolha um ataque.'),
  ).toBeInTheDocument();
  expect(prepareBattle).toHaveBeenCalledWith(
    players,
    'easy',
    expect.anything(),
    expect.anything(),
  );
  fireEvent.click(screen.getByRole('button', { name: /flame.*PP 10\/10/i }));
  fireEvent.click(screen.getByRole('button', { name: /flame.*PP 10\/10/i }));
  expect(await screen.findByText('alpha usou flame.')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: /flame.*PP 9\/10/i }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Trocar para beta/ }));
  expect(await screen.findByText('Você enviou beta.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Sair da batalha' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Iniciar batalha' }),
    ).toBeEnabled(),
  );
});

test('progresso inválido não desbloqueia dificuldades fora de ordem', () => {
  expect(parseArenaProgress('{')).toEqual(['easy']);
  expect(parseArenaProgress('["easy","hard"]')).toEqual(['easy']);
  expect(parseArenaProgress('["easy","normal"]')).toEqual(['easy', 'normal']);
});

test('menos de três favoritos orienta completar a equipe', async () => {
  localStorage.setItem('pokemerx.favorites', '[1,2]');
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PreferencesProvider>
        <Arena />
      </PreferencesProvider>
    </QueryClientProvider>,
  );
  expect(await screen.findByText(/mais 1 favorito/)).toBeInTheDocument();
  expect(
    screen.getByRole('link', { name: 'Explorar Pokédex' }),
  ).toHaveAttribute('href', '/pokedex');
  expect(
    screen.queryByRole('button', { name: 'Iniciar batalha' }),
  ).not.toBeInTheDocument();
});

test('vitória em equipe persiste o desbloqueio da dificuldade Normal', async () => {
  const players = [
    pokemon(1, 'alpha'),
    pokemon(2, 'beta'),
    pokemon(3, 'gamma'),
  ];
  const opponents = [
    pokemon(4, 'delta'),
    pokemon(5, 'epsilon'),
    pokemon(6, 'zeta'),
  ];
  localStorage.setItem('pokemerx.favorites', '[1,2,3]');
  vi.mocked(loadCatalogIndex).mockResolvedValue(
    players.map(({ id, name }) => ({
      id,
      pokemonId: id,
      name,
      speciesName: name,
    })),
  );
  vi.mocked(loadCatalogPage).mockImplementation(async (entries) =>
    entries.map((entry) => ({
      entry,
      pokemon: players.find(({ id }) => id === entry.id),
    })),
  );
  const state = createBattleState(
    players.map((pokemon) => ({ pokemon, moves: [move] })),
    opponents.map((pokemon) => ({ pokemon, moves: [move] })),
  );
  state.opponentTeam.forEach((member) => {
    member.hp = 1;
  });
  vi.mocked(prepareBattle).mockResolvedValue({ state, relations: { fire } });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PreferencesProvider>
        <Arena />
      </PreferencesProvider>
    </QueryClientProvider>,
  );
  for (const name of ['alpha', 'beta', 'gamma'])
    fireEvent.click(
      await screen.findByRole('button', {
        name: new RegExp(`Adicionar ${name} à equipe`),
      }),
    );
  fireEvent.click(
    await screen.findByRole('button', { name: 'Iniciar batalha' }),
  );
  fireEvent.click(
    await screen.findByRole('button', { name: /flame.*PP 10\/10/i }),
  );
  await screen.findByText('O adversário enviou epsilon.');
  fireEvent.click(screen.getByRole('button', { name: /flame.*PP 9\/10/i }));
  await screen.findByText('O adversário enviou zeta.');
  fireEvent.click(screen.getByRole('button', { name: /flame.*PP 8\/10/i }));
  expect(await screen.findByText('Vitória!')).toBeInTheDocument();
  expect(localStorage.getItem('pokemerx.arena.progress')).toBe(
    '["easy","normal"]',
  );
});
