import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import {
  availableMoveVersions,
  describeLearnMethod,
  movesForVersion,
} from '@/features/pokemon/move-utils';
import { PokemonMoves } from '@/features/pokemon/pokemon-moves';
import { pokeApi } from '@/services/poke-api';
import type { Move, Pokemon, PokemonMove } from '@/types/pokemon';

const version = (name: string) => ({
  name,
  url: `https://pokeapi.co/api/v2/version-group/${name}/`,
});
const pokemonMove = (id: number, group = 'red-blue'): PokemonMove => ({
  move: { name: `move-${id}`, url: `https://pokeapi.co/api/v2/move/${id}/` },
  version_group_details: [
    {
      level_learned_at: id,
      move_learn_method: { name: 'level-up', url: '' },
      version_group: version(group),
    },
  ],
});
const pokemon: Pokemon = {
  id: 1,
  name: 'bulbasaur',
  is_default: true,
  species: {
    name: 'bulbasaur',
    url: 'https://pokeapi.co/api/v2/pokemon-species/1/',
  },
  types: [],
  height: 7,
  weight: 69,
  abilities: [],
  stats: [],
  sprites: { front_default: null },
  moves: Array.from({ length: 12 }, (_, index) => pokemonMove(index + 1)),
};
const move: Move = {
  id: 1,
  name: 'move-1',
  accuracy: null,
  power: null,
  pp: 20,
  type: { name: 'grass', url: '' },
  damage_class: { name: 'status', url: '' },
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test('filtra ataques por versão e preserva métodos e níveis reais', () => {
  const moves = [pokemonMove(1), pokemonMove(2, 'gold-silver')];
  expect(availableMoveVersions(moves).map(({ name }) => name)).toEqual([
    'gold-silver',
    'red-blue',
  ]);
  expect(
    movesForVersion(moves, 'red-blue').map(({ move }) => move.name),
  ).toEqual(['move-1']);
  expect(describeLearnMethod(moves[0].version_group_details[0])).toBe(
    'Nível 1',
  );
  expect(
    describeLearnMethod({
      level_learned_at: 0,
      move_learn_method: { name: 'machine', url: '' },
      version_group: version('red-blue'),
    }),
  ).toBe('Máquina');
});

test('carrega somente oito ataques visíveis e usa dados faltantes sem inventar valores', async () => {
  const fetchMove = vi.spyOn(pokeApi, 'moveFromUrl').mockResolvedValue(move);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PokemonMoves pokemon={pokemon} />
    </QueryClientProvider>,
  );

  await waitFor(() => expect(fetchMove).toHaveBeenCalledTimes(8));
  expect(screen.getByText('12 ataques nesta versão')).toBeInTheDocument();
  await waitFor(() =>
    expect(screen.getAllByText('—').length).toBeGreaterThan(0),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));
  await waitFor(() => expect(fetchMove).toHaveBeenCalledTimes(12));
});

test('troca o grupo de versões e permite tentar novamente após erro', async () => {
  const fetchMove = vi
    .spyOn(pokeApi, 'moveFromUrl')
    .mockRejectedValueOnce(new Error('Falha da API'))
    .mockResolvedValue(move);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PokemonMoves
        pokemon={{
          ...pokemon,
          moves: [pokemonMove(1), pokemonMove(2, 'gold-silver')],
        }}
      />
    </QueryClientProvider>,
  );

  expect(screen.getByText('1 ataque nesta versão')).toBeInTheDocument();
  expect(await screen.findByRole('alert')).toHaveTextContent('Falha da API');
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  await waitFor(() => expect(fetchMove).toHaveBeenCalledTimes(2));
  fireEvent.change(screen.getByLabelText('Versão dos jogos'), {
    target: { value: 'red-blue' },
  });
  await waitFor(() => expect(fetchMove).toHaveBeenCalledTimes(3));
  expect(screen.getByText('move 1')).toBeInTheDocument();
});
