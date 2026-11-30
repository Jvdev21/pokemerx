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
import { Arena } from '@/features/arena/arena';
import { prepareBattle } from '@/features/arena/arena-data';
import { createBattleState } from '@/features/arena/battle-engine';
import {
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import { PreferencesProvider } from '@/features/profile/preferences';
import { parseArenaProgress } from '@/features/profile/trainer-profile';
import type { Move, Pokemon, PokemonType } from '@/types/pokemon';

vi.mock('next/navigation', async (original) => ({
  ...(await original<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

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
  vi.unstubAllGlobals();
});

test('pagina favoritos da Arena e preserva a equipe ao redimensionar e remover favoritos', async () => {
  let mobile = false;
  let onChange: (() => void) | undefined;
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      get matches() {
        return query.includes('max-width: 600px') && mobile;
      },
      addEventListener: (_event: string, listener: () => void) => {
        if (query.includes('max-width: 600px')) onChange = listener;
      },
      removeEventListener: vi.fn(),
    })),
  );
  const players = Array.from({ length: 15 }, (_, index) =>
    pokemon(index + 1, `pokemon-${index + 1}`),
  );
  localStorage.setItem(
    'pokemerx.favorites',
    JSON.stringify(players.map(({ id }) => id)),
  );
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

  const pages = () =>
    screen.getByRole('navigation', { name: 'Páginas da coleção da Arena' });
  const selection = within(
    screen.getByRole('region', { name: 'Coleção de favoritos' }),
  );
  expect(
    await screen.findByRole(
      'button',
      {
        name: 'Adicionar pokemon-12 à equipe, #012',
      },
      { timeout: 5000 },
    ),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('button', {
      name: 'Adicionar pokemon-13 à equipe, #013',
    }),
  ).not.toBeInTheDocument();
  expect(
    selection.getAllByRole('button', { name: /Adicionar .* à equipe/ }),
  ).toHaveLength(12);
  expect(pages()).toHaveTextContent('1 / 2');
  fireEvent.click(
    screen.getByRole('button', { name: 'Adicionar pokemon-1 à equipe, #001' }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Próxima página' }));
  expect(
    await screen.findByRole('button', {
      name: 'Adicionar pokemon-13 à equipe, #013',
    }),
  ).toBeInTheDocument();
  expect(pages()).toHaveTextContent('2 / 2');
  fireEvent.click(
    screen.getByRole('button', { name: 'Adicionar pokemon-13 à equipe, #013' }),
  );

  act(() => {
    mobile = true;
    onChange?.();
  });
  expect(pages()).toHaveTextContent('4 / 4');
  expect(
    screen.getByRole('button', { name: 'Remover pokemon-13 da equipe, #013' }),
  ).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(
    screen.getByRole('button', { name: 'Adicionar pokemon-14 à equipe, #014' }),
  );
  expect(
    screen.getByRole('button', { name: 'Adicionar pokemon-15 à equipe, #015' }),
  ).toBeDisabled();
  expect(screen.getByText('(3/3)')).toBeInTheDocument();

  act(() => {
    localStorage.setItem(
      'pokemerx.favorites',
      JSON.stringify(players.slice(0, 12).map(({ id }) => id)),
    );
    window.dispatchEvent(new Event('storage'));
  });
  await waitFor(() => expect(pages()).toHaveTextContent('3 / 3'));
  expect(
    await screen.findByRole('button', {
      name: 'Adicionar pokemon-9 à equipe, #009',
    }),
  ).toBeInTheDocument();
  expect(
    selection.getAllByRole('button', { name: /Adicionar .* à equipe/ }),
  ).toHaveLength(4);
  expect(screen.getByText('(1/3)')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }));
  fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }));
  expect(
    await screen.findByRole('button', {
      name: 'Remover pokemon-1 da equipe, #001',
    }),
  ).toHaveAttribute('aria-pressed', 'true');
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
        <a href="/pokedex">Abrir Pokédex</a>
      </PreferencesProvider>
    </QueryClientProvider>,
  );

  const start = await screen.findByRole('button', { name: 'Iniciar batalha' });
  expect(
    screen.queryByRole('navigation', { name: 'Páginas da coleção da Arena' }),
  ).not.toBeInTheDocument();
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
  const hp = screen.getByRole('progressbar', { name: 'HP de alpha' });
  const remainingHp = hp.getAttribute('aria-valuenow');
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1366, 768],
  ]) {
    vi.stubGlobal('innerWidth', width);
    vi.stubGlobal('innerHeight', height);
    fireEvent(window, new Event('resize'));
    expect(
      screen.getByRole('progressbar', { name: 'HP de alpha' }),
    ).toHaveAttribute('aria-valuenow', remainingHp);
    expect(
      screen.getByRole('button', { name: /flame.*PP 9\/10/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('alpha usou flame.')).toBeInTheDocument();
  }
  expect(prepareBattle).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Trocar / Equipes' }));
  fireEvent.click(screen.getByRole('button', { name: /Trocar para beta/ }));
  expect(await screen.findByText('Você enviou beta.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Sair da batalha' }));
  expect(
    screen.getByRole('alertdialog', { name: 'Batalha em andamento' }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar batalha' }));
  fireEvent.click(screen.getByRole('button', { name: 'Trocar / Equipes' }));
  expect(
    screen.getByRole('button', { name: /Trocar para beta/ }),
  ).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  fireEvent.click(screen.getByRole('link', { name: 'Abrir Pokédex' }));
  expect(
    screen.getByRole('alertdialog', { name: 'Batalha em andamento' }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar batalha' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sair da batalha' }));
  fireEvent.click(screen.getByRole('button', { name: 'Abandonar batalha' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Iniciar batalha' }),
    ).toBeEnabled(),
  );
  expect(
    JSON.parse(localStorage.getItem('pokemerx.profile') ?? '{}'),
  ).toMatchObject({ wins: 0, losses: 0, badges: [] });
});

test('remove da equipe pelo ID da espécie quando a variedade tem outro ID', async () => {
  localStorage.setItem('pokemerx.favorites', '[1,2,3]');
  vi.mocked(loadCatalogIndex).mockResolvedValue(
    [1, 2, 3].map((id) => ({
      id,
      pokemonId: id,
      name: `pokemon-${id}`,
      speciesName: `pokemon-${id}`,
    })),
  );
  vi.mocked(loadCatalogPage).mockImplementation(async (entries) =>
    entries.map((entry) => ({
      entry,
      pokemon: pokemon(
        entry.id === 1 ? 10001 : entry.id,
        `pokemon-${entry.id}`,
      ),
    })),
  );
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

  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Adicionar pokemon-1 à equipe, #001',
    }),
  );
  expect(
    await screen.findByRole('button', {
      name: 'Remover pokemon-1 da equipe',
    }),
  ).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', { name: 'Remover pokemon-1 da equipe' }),
  );
  await waitFor(() =>
    expect(
      screen.getByRole('button', {
        name: 'Adicionar pokemon-1 à equipe, #001',
      }),
    ).toHaveAttribute('aria-pressed', 'false'),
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

test('favorito removido da equipe exige substituição antes de batalhar', async () => {
  const players = [
    pokemon(1, 'alpha'),
    pokemon(3, 'gamma'),
    pokemon(4, 'delta'),
  ];
  localStorage.setItem('pokemerx.favorites', '[1,3,4]');
  localStorage.setItem(
    'pokemerx.profile',
    JSON.stringify({
      avatar: 'red',
      teamIds: [1, 2, 3],
      wins: 0,
      losses: 0,
      badges: [],
    }),
  );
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
  expect(screen.getByText('(2/3)')).toBeInTheDocument();
  expect(start).toBeDisabled();
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Adicionar delta à equipe, #004',
    }),
  );
  await waitFor(() => expect(start).toBeEnabled());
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
  await waitFor(() =>
    expect(
      JSON.parse(localStorage.getItem('pokemerx.profile') ?? '{}'),
    ).toMatchObject({ wins: 1, badges: ['easy'] }),
  );
});
