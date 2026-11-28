import { expect, test } from 'vitest';
import {
  availableMoves,
  battleStatsFromPokemon,
  calculateDamage,
  createBattleState,
  resolveTurn,
  switchPlayer,
  toggleTeamMember,
  nextDifficulty,
  unlockedAfterBattle,
  defeatTip,
  turnOrder,
  typeEffectiveness,
} from '@/features/arena/battle-engine';
import {
  isOffensiveMove,
  selectBattleMoves,
  selectArenaVersion,
} from '@/features/arena/arena-data';
import type { Move, Pokemon, PokemonType } from '@/types/pokemon';

const resource = (name: string) => ({
  name,
  url: `https://pokeapi.co/api/v2/type/${name}/`,
});
const baseStats = (speed: number) =>
  [
    ['hp', 80],
    ['attack', 90],
    ['defense', 80],
    ['special-attack', 95],
    ['special-defense', 80],
    ['speed', speed],
  ].map(([name, value]) => ({
    stat: resource(String(name)),
    base_stat: Number(value),
  }));
const pokemon = (name: string, types: string[], speed = 80): Pokemon => ({
  id: name === 'alpha' ? 1 : 2,
  name,
  is_default: true,
  species: resource(name),
  types: types.map((type, index) => ({
    slot: index + 1,
    type: resource(type),
  })),
  height: 10,
  weight: 100,
  abilities: [],
  stats: baseStats(speed),
  sprites: { front_default: null },
});
const move = (id: number, type = 'fire', power = 80, pp = 10): Move => ({
  id,
  name: `move-${id}`,
  accuracy: 100,
  power,
  pp,
  type: resource(type),
  damage_class: resource('physical'),
});
const relation = (
  name: string,
  double: string[] = [],
  half: string[] = [],
  immune: string[] = [],
): PokemonType => ({
  id: 1,
  name,
  pokemon: [],
  damage_relations: {
    double_damage_to: double.map(resource),
    half_damage_to: half.map(resource),
    no_damage_to: immune.map(resource),
  },
});

test('deriva atributos do nível 50 e calcula dano sem alterar dados base', () => {
  const player = pokemon('alpha', ['fire']);
  const foe = pokemon('beta', ['grass']);
  const battle = createBattleState(player, [move(1)], foe, [move(2, 'grass')]);
  expect(battleStatsFromPokemon(player)).toEqual({
    hp: 140,
    attack: 95,
    defense: 85,
    specialAttack: 100,
    specialDefense: 85,
    speed: 85,
  });
  const damage = calculateDamage(
    battle.player,
    battle.opponent,
    move(1),
    relation('fire', ['grass']),
    0,
  );
  expect(damage).toBeGreaterThan(0);
  expect(
    calculateDamage(
      battle.player,
      battle.opponent,
      move(1),
      relation('fire', [], [], ['grass']),
      0,
    ),
  ).toBe(0);
  expect(player.stats[0]?.base_stat).toBe(80);
});

test('combina efetividade de tipos duplos e respeita imunidades', () => {
  const electric = relation(
    'electric',
    ['water', 'flying'],
    ['grass'],
    ['ground'],
  );
  expect(typeEffectiveness(electric, ['water'])).toBe(2);
  expect(typeEffectiveness(electric, ['water', 'flying'])).toBe(4);
  expect(typeEffectiveness(electric, ['water', 'grass'])).toBe(1);
  expect(typeEffectiveness(electric, ['water', 'ground'])).toBe(0);
});

test('velocidade define a ordem e empates usam o sorteio recebido', () => {
  expect(turnOrder(100, 50, 0)).toEqual(['player', 'opponent']);
  expect(turnOrder(50, 100, 0)).toEqual(['opponent', 'player']);
  expect(turnOrder(50, 50, 0.4)).toEqual(['player', 'opponent']);
  expect(turnOrder(50, 50, 0.6)).toEqual(['opponent', 'player']);
});

test('turno reduz HP e PP, registra vitória e bloqueia ataque inválido', () => {
  const initial = createBattleState(
    pokemon('alpha', ['fire'], 100),
    [move(1, 'fire', 80, 1)],
    pokemon('beta', ['grass'], 30),
    [move(2, 'grass')],
  );
  const relations = {
    fire: relation('fire', ['grass']),
    grass: relation('grass'),
  };
  expect(resolveTurn(initial, 999, 2, relations, () => 0)).toBe(initial);
  const next = resolveTurn(initial, 1, 2, relations, () => 0);
  expect(next.player.moves[0]?.pp).toBe(0);
  expect(initial.player.moves[0]?.pp).toBe(1);
  expect(next.opponent.hp).toBeLessThan(initial.opponent.hp);
  expect(next.opponent.hp).toBeGreaterThanOrEqual(0);
  expect(next.result).toBe('lost');
  expect(availableMoves(next.player)).toHaveLength(0);
  expect(resolveTurn(next, 1, 2, relations, () => 0)).toBe(next);
});

test('encerramento por nocaute produz vitória ou derrota', () => {
  const relations = { fire: relation('fire'), water: relation('water') };
  const initial = createBattleState(
    pokemon('alpha', ['fire'], 100),
    [move(1, 'fire', 200)],
    pokemon('beta', ['water'], 30),
    [move(2, 'water', 200)],
  );
  const win = resolveTurn(
    { ...initial, opponent: { ...initial.opponent, hp: 1 } },
    1,
    2,
    relations,
    () => 0,
  );
  expect(win.result).toBe('won');
  expect(win.opponent.hp).toBe(0);
  const loss = resolveTurn(
    { ...initial, player: { ...initial.player, hp: 1 } },
    1,
    2,
    relations,
    () => 0,
  );
  expect(loss.result).toBe('lost');
  expect(loss.player.hp).toBe(0);
});

test('somente ataques ofensivos com dados necessários são selecionáveis', () => {
  expect(isOffensiveMove(move(1))).toBe(true);
  expect(isOffensiveMove({ ...move(1), power: null })).toBe(false);
  expect(isOffensiveMove({ ...move(1), accuracy: null })).toBe(false);
  expect(
    isOffensiveMove({ ...move(1), damage_class: resource('status') }),
  ).toBe(false);
});

test('escolha automática usa versão válida e prioriza ataques de tipos variados', () => {
  const candidate = {
    ...pokemon('alpha', ['fire']),
    moves: [
      {
        move: resource('blast'),
        version_group_details: [
          {
            level_learned_at: 1,
            move_learn_method: resource('level-up'),
            version_group: resource('red-blue'),
          },
        ],
      },
    ],
  };
  expect(selectArenaVersion(candidate)).toBe('red-blue');
  const options = [
    move(1, 'fire', 100),
    move(2, 'fire', 90),
    move(3, 'water', 70),
  ].map((move) => ({ move, methods: [] }));
  expect(selectBattleMoves(options).map(({ id }) => id)).toEqual([1, 3, 2]);
});

test('equipe mantém três IDs distintos e avanço de dificuldade é sequencial', () => {
  expect(toggleTeamMember([1, 2], 2)).toEqual([1]);
  expect(toggleTeamMember([1, 2], 3)).toEqual([1, 2, 3]);
  expect(toggleTeamMember([1, 2, 3], 4)).toEqual([1, 2, 3]);
  expect(nextDifficulty('easy')).toBe('normal');
  expect(nextDifficulty('master')).toBeNull();
  expect(unlockedAfterBattle(['easy'], 'easy', 'lost')).toEqual(['easy']);
  expect(unlockedAfterBattle(['easy'], 'easy', 'won')).toEqual([
    'easy',
    'normal',
  ]);
  expect(unlockedAfterBattle(['easy', 'normal'], 'normal', 'won')).toEqual([
    'easy',
    'normal',
    'hard',
  ]);
});

test('troca preserva HP e PP dos integrantes e não permite Pokémon derrotado', () => {
  const players = [1, 2, 3].map((id) => ({
    pokemon: { ...pokemon(`player-${id}`, ['fire']), id },
    moves: [move(id)],
  }));
  const foes = [4, 5, 6].map((id) => ({
    pokemon: { ...pokemon(`foe-${id}`, ['fire']), id },
    moves: [move(id)],
  }));
  const relations = { fire: relation('fire') };
  const initial = createBattleState(players, foes);
  const afterAttack = resolveTurn(initial, 1, 4, relations, () => 0);
  const afterSwitch = switchPlayer(afterAttack, 1, 4, relations, () => 0);
  expect(afterSwitch.playerIndex).toBe(1);
  expect(afterSwitch.playerTeam[0].moves[0].pp).toBe(9);
  expect(afterSwitch.playerTeam[0].hp).toBeLessThan(initial.player.hp);
  const back = switchPlayer(afterSwitch, 0, 4, relations, () => 0);
  expect(back.player.moves[0].pp).toBe(9);
  const fainted = {
    ...back,
    playerTeam: back.playerTeam.map((member, index) =>
      index === 2 ? { ...member, hp: 0 } : member,
    ),
  };
  expect(switchPlayer(fainted, 2, 4, relations, () => 0)).toBe(fainted);
});

test('nocaute substitui adversário e exige troca do jogador antes de atacar', () => {
  const players = [1, 2, 3].map((id) => ({
    pokemon: { ...pokemon(`player-${id}`, ['fire']), id },
    moves: [move(id, 'fire', 200)],
  }));
  const foes = [4, 5, 6].map((id) => ({
    pokemon: { ...pokemon(`foe-${id}`, ['fire']), id },
    moves: [move(id, 'fire', 200)],
  }));
  const relations = { fire: relation('fire') };
  const initial = createBattleState(players, foes);
  const first = resolveTurn(
    { ...initial, opponent: { ...initial.opponent, hp: 1 } },
    1,
    4,
    relations,
    () => 0,
  );
  expect(first.result).toBe('playing');
  expect(first.opponentIndex).toBe(1);
  const forced = resolveTurn(
    { ...first, player: { ...first.player, hp: 1 } },
    1,
    5,
    relations,
    () => 0.99,
  );
  expect(forced.result).toBe('playing');
  expect(forced.player.hp).toBe(0);
  expect(resolveTurn(forced, 1, 5, relations, () => 0)).toBe(forced);
  expect(switchPlayer(forced, 1, 5, relations, () => 0).playerIndex).toBe(1);
});

test('dicas dependem dos eventos reais da batalha', () => {
  const initial = createBattleState(
    pokemon('alpha', ['fire']),
    [move(1)],
    pokemon('beta', ['water']),
    [move(2)],
  );
  expect(
    defeatTip({
      ...initial,
      events: { ...initial.events, superEffectiveHits: 2 },
    }),
  ).toMatch(/super efetivos/);
  expect(
    defeatTip({ ...initial, events: { ...initial.events, ppExhausted: true } }),
  ).toMatch(/PP/);
});

test('vitória e derrota só ocorrem após esgotar as equipes', () => {
  const team = (prefix: string, speed: number, start: number) =>
    [0, 1, 2].map((offset) => ({
      pokemon: {
        ...pokemon(`${prefix}-${offset}`, ['fire'], speed),
        id: start + offset,
      },
      moves: [move(start + offset, 'fire', 100)],
    }));
  const relations = { fire: relation('fire') };
  const win = createBattleState(team('player', 100, 1), team('foe', 30, 4));
  win.opponentTeam.forEach((member) => {
    member.hp = 1;
  });
  let progress = win;
  for (let index = 0; index < 3; index += 1) {
    progress = resolveTurn(progress, 1, 4 + index, relations, () => 0);
    expect(progress.result).toBe(index === 2 ? 'won' : 'playing');
  }
  const loss = createBattleState(team('player', 30, 1), team('foe', 100, 4));
  loss.playerTeam.forEach((member) => {
    member.hp = 1;
  });
  progress = loss;
  for (let index = 0; index < 3; index += 1) {
    progress = resolveTurn(progress, 1 + index, 4, relations, () => 0);
    expect(progress.result).toBe(index === 2 ? 'lost' : 'playing');
    if (index < 2)
      progress = switchPlayer(progress, index + 1, 4, relations, () => 0);
  }
});
