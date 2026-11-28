import type { Move, Pokemon, PokemonType } from '@/types/pokemon';

export const ARENA_LEVEL = 50;

export interface BattleStats {
  hp: number;
  attack: number;
  defense: number;
  specialAttack: number;
  specialDefense: number;
  speed: number;
}

export interface BattleMove {
  move: Move;
  pp: number;
}

export interface Combatant {
  pokemon: Pokemon;
  stats: BattleStats;
  hp: number;
  moves: BattleMove[];
}

export interface BattleState {
  playerTeam: Combatant[];
  opponentTeam: Combatant[];
  playerIndex: number;
  opponentIndex: number;
  player: Combatant;
  opponent: Combatant;
  turn: number;
  log: string[];
  result: 'playing' | 'won' | 'lost';
  events: {
    superEffectiveHits: number;
    ineffectiveHits: number;
    ppExhausted: boolean;
    heavyFirstHits: number;
  };
}

export type Difficulty = 'easy' | 'normal' | 'hard' | 'master';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard', 'master'];
export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Fácil',
  normal: 'Normal',
  hard: 'Difícil',
  master: 'Mestre',
};

export function toggleTeamMember(team: number[], id: number) {
  return team.includes(id)
    ? team.filter((member) => member !== id)
    : team.length < 3
      ? [...team, id]
      : team;
}

export function nextDifficulty(difficulty: Difficulty): Difficulty | null {
  return DIFFICULTIES[DIFFICULTIES.indexOf(difficulty) + 1] ?? null;
}

export function unlockedAfterBattle(
  unlocked: Difficulty[],
  difficulty: Difficulty,
  result: BattleState['result'],
) {
  if (result !== 'won') return unlocked;
  const next = nextDifficulty(difficulty);
  if (!next || unlocked.includes(next)) return unlocked;
  return DIFFICULTIES.slice(0, DIFFICULTIES.indexOf(next) + 1);
}

export function defeatTip(state: BattleState) {
  if (state.events.ppExhausted)
    return 'Seus movimentos ficaram sem PP. Varie os ataques e preserve PP para os últimos adversários.';
  if (state.events.superEffectiveHits >= 2)
    return 'O adversário usou ataques super efetivos. Experimente Pokémon com tipos mais resistentes.';
  if (state.events.ineffectiveHits >= 2)
    return 'Alguns ataques tiveram pouca efetividade. Experimente movimentos de outros tipos.';
  const types = new Set(
    state.playerTeam.flatMap(({ pokemon }) =>
      pokemon.types.map(({ type }) => type.name),
    ),
  );
  if (types.size < 3)
    return 'Sua equipe tem pouca diversidade de tipos. Combine Pokémon com tipos diferentes.';
  if (state.events.heavyFirstHits > 0)
    return 'Seu Pokémon recebeu muito dano antes de atacar. Considere um integrante mais veloz.';
  return 'Sua equipe foi derrotada. Observe o HP restante de cada adversário e planeje as trocas.';
}

export function battleStatsFromPokemon(pokemon: Pokemon): BattleStats {
  const base = new Map(
    pokemon.stats.map(({ stat, base_stat }) => [stat.name, base_stat]),
  );
  const required = [
    'hp',
    'attack',
    'defense',
    'special-attack',
    'special-defense',
    'speed',
  ];
  if (required.some((name) => !Number.isFinite(base.get(name)))) {
    throw new Error(`Atributos de ${pokemon.name} indisponíveis na PokéAPI.`);
  }
  const stat = (name: string) => Math.max(1, Math.floor(base.get(name)! + 5));
  return {
    hp: Math.max(1, Math.floor(base.get('hp')! + ARENA_LEVEL + 10)),
    attack: stat('attack'),
    defense: stat('defense'),
    specialAttack: stat('special-attack'),
    specialDefense: stat('special-defense'),
    speed: stat('speed'),
  };
}

export function typeEffectiveness(
  attackingType: PokemonType,
  defendingTypes: string[],
) {
  return defendingTypes.reduce((factor, name) => {
    const relations = attackingType.damage_relations;
    if (relations.no_damage_to.some((type) => type.name === name)) return 0;
    if (relations.double_damage_to.some((type) => type.name === name))
      return factor * 2;
    if (relations.half_damage_to.some((type) => type.name === name))
      return factor / 2;
    return factor;
  }, 1);
}

export function turnOrder(
  playerSpeed: number,
  opponentSpeed: number,
  tieRoll: number,
): ('player' | 'opponent')[] {
  if (playerSpeed === opponentSpeed)
    return tieRoll < 0.5 ? ['player', 'opponent'] : ['opponent', 'player'];
  return playerSpeed > opponentSpeed
    ? ['player', 'opponent']
    : ['opponent', 'player'];
}

export function calculateDamage(
  attacker: Combatant,
  defender: Combatant,
  move: Move,
  attackingType: PokemonType,
  roll: number,
) {
  const effectiveness = typeEffectiveness(
    attackingType,
    defender.pokemon.types.map(({ type }) => type.name),
  );
  if (effectiveness === 0 || !move.power || move.power <= 0) return 0;
  const special = move.damage_class.name === 'special';
  const attack = special ? attacker.stats.specialAttack : attacker.stats.attack;
  const defense = special
    ? defender.stats.specialDefense
    : defender.stats.defense;
  const sameType = attacker.pokemon.types.some(
    ({ type }) => type.name === move.type.name,
  )
    ? 1.5
    : 1;
  const base =
    (((2 * ARENA_LEVEL) / 5 + 2) * move.power * attack) / (50 * defense) + 2;
  const variance = 0.85 + 0.15 * Math.min(1, Math.max(0, roll));
  return Math.max(1, Math.floor(base * sameType * effectiveness * variance));
}

export function createBattleState(
  playerPokemon: Pokemon | { pokemon: Pokemon; moves: Move[] }[],
  playerMoves: Move[] | { pokemon: Pokemon; moves: Move[] }[],
  opponentPokemon?: Pokemon,
  opponentMoves?: Move[],
): BattleState {
  const players = Array.isArray(playerPokemon)
    ? playerPokemon
    : [{ pokemon: playerPokemon, moves: playerMoves as Move[] }];
  const opponents = Array.isArray(playerPokemon)
    ? (playerMoves as { pokemon: Pokemon; moves: Move[] }[])
    : [{ pokemon: opponentPokemon!, moves: opponentMoves! }];
  if (
    !players.length ||
    !opponents.length ||
    players.some(({ moves }) => !moves.length) ||
    opponents.some(({ moves }) => !moves.length)
  )
    throw new Error('Todos os Pokémon precisam de ataques ofensivos.');
  const create = (pokemon: Pokemon, moves: Move[]): Combatant => {
    const stats = battleStatsFromPokemon(pokemon);
    return {
      pokemon,
      stats,
      hp: stats.hp,
      moves: moves.slice(0, 4).map((move) => ({ move, pp: move.pp ?? 0 })),
    };
  };
  const playerTeam = players.map(({ pokemon, moves }) =>
    create(pokemon, moves),
  );
  const opponentTeam = opponents.map(({ pokemon, moves }) =>
    create(pokemon, moves),
  );
  return {
    playerTeam,
    opponentTeam,
    playerIndex: 0,
    opponentIndex: 0,
    player: playerTeam[0],
    opponent: opponentTeam[0],
    turn: 1,
    log: ['A batalha começou! Escolha um ataque.'],
    result: 'playing',
    events: {
      superEffectiveHits: 0,
      ineffectiveHits: 0,
      ppExhausted: false,
      heavyFirstHits: 0,
    },
  };
}

function cloneState(state: BattleState): BattleState {
  const clone = (team: Combatant[]) =>
    team.map((member) => ({
      ...member,
      moves: member.moves.map((slot) => ({ ...slot })),
    }));
  const playerTeam = clone(state.playerTeam);
  const opponentTeam = clone(state.opponentTeam);
  // The active fields are kept for callers that display only the current pair.
  playerTeam[state.playerIndex] = {
    ...state.player,
    moves: state.player.moves.map((slot) => ({ ...slot })),
  };
  opponentTeam[state.opponentIndex] = {
    ...state.opponent,
    moves: state.opponent.moves.map((slot) => ({ ...slot })),
  };
  return {
    ...state,
    playerTeam,
    opponentTeam,
    player: playerTeam[state.playerIndex],
    opponent: opponentTeam[state.opponentIndex],
    events: { ...state.events },
    log: [],
  };
}

function nextUsable(team: Combatant[], current: number) {
  return team.findIndex(
    (member, index) =>
      index !== current && member.hp > 0 && availableMoves(member).length > 0,
  );
}

export function switchPlayer(
  state: BattleState,
  index: number,
  opponentMoveId: number | null,
  relations: Record<string, PokemonType>,
  random: () => number,
) {
  if (
    state.result !== 'playing' ||
    index === state.playerIndex ||
    !state.playerTeam[index] ||
    state.playerTeam[index].hp <= 0 ||
    availableMoves(state.playerTeam[index]).length === 0
  )
    return state;
  const next = cloneState(state);
  const forced =
    next.player.hp === 0 || availableMoves(next.player).length === 0;
  next.playerIndex = index;
  next.player = next.playerTeam[index];
  next.log.push(`Você enviou ${next.player.pokemon.name}.`);
  if (!forced) {
    next.turn += 1;
    opponentAttack(next, opponentMoveId, relations, random);
  }
  settleBattle(next);
  return next;
}

function opponentAttack(
  state: BattleState,
  moveId: number | null,
  relations: Record<string, PokemonType>,
  random: () => number,
) {
  const slot = state.opponent.moves.find(
    ({ move, pp }) => move.id === moveId && pp > 0,
  );
  if (!slot || state.opponent.hp === 0 || state.player.hp === 0) return;
  attack(state, 'opponent', slot, relations, random);
}

function settleBattle(state: BattleState) {
  if (state.opponent.hp === 0 || availableMoves(state.opponent).length === 0) {
    const nextIndex = nextUsable(state.opponentTeam, state.opponentIndex);
    if (nextIndex >= 0) {
      state.opponentIndex = nextIndex;
      state.opponent = state.opponentTeam[nextIndex];
      state.log.push(`O adversário enviou ${state.opponent.pokemon.name}.`);
    } else {
      state.result = 'won';
    }
  }
  if (
    state.result === 'playing' &&
    (state.player.hp === 0 || availableMoves(state.player).length === 0)
  ) {
    state.events.ppExhausted ||= state.player.hp > 0;
    if (nextUsable(state.playerTeam, state.playerIndex) < 0)
      state.result = 'lost';
    else state.log.push('Escolha outro integrante da equipe.');
  }
}

function attack(
  state: BattleState,
  actor: 'player' | 'opponent',
  slot: BattleMove,
  relations: Record<string, PokemonType>,
  random: () => number,
) {
  const attacker = state[actor];
  const defender = actor === 'player' ? state.opponent : state.player;
  const relation = relations[slot.move.type.name];
  if (!relation) throw new Error('Relação de tipos indisponível.');
  slot.pp -= 1;
  state.log.push(
    `${attacker.pokemon.name} usou ${slot.move.name.replaceAll('-', ' ')}.`,
  );
  if (random() * 100 >= (slot.move.accuracy ?? 0)) {
    state.log.push('O ataque errou!');
    return;
  }
  const effectiveness = typeEffectiveness(
    relation,
    defender.pokemon.types.map(({ type }) => type.name),
  );
  const damage = calculateDamage(
    attacker,
    defender,
    slot.move,
    relation,
    random(),
  );
  defender.hp = Math.max(0, defender.hp - damage);
  if (effectiveness === 0) state.log.push('Sem efeito.');
  else if (effectiveness > 1) state.log.push('Ataque super efetivo!');
  else if (effectiveness < 1) state.log.push('Ataque pouco efetivo.');
  if (actor === 'opponent') {
    if (effectiveness > 1) state.events.superEffectiveHits += 1;
    if (
      damage >= defender.stats.hp * 0.35 &&
      attacker.stats.speed > defender.stats.speed
    )
      state.events.heavyFirstHits += 1;
  } else if (effectiveness < 1) state.events.ineffectiveHits += 1;
  state.log.push(`${defender.pokemon.name} perdeu ${damage} HP.`);
}

export function availableMoves(combatant: Combatant) {
  return combatant.moves.filter(({ pp }) => pp > 0);
}

export function chooseOpponentMove(combatant: Combatant, roll: number) {
  const moves = availableMoves(combatant);
  return moves[Math.min(moves.length - 1, Math.floor(roll * moves.length))]
    ?.move;
}

export function resolveTurn(
  state: BattleState,
  playerMoveId: number,
  opponentMoveId: number | null,
  relations: Record<string, PokemonType>,
  random: () => number,
): BattleState {
  if (state.result !== 'playing') return state;
  const playerMove = state.player.moves.find(
    ({ move }) => move.id === playerMoveId,
  );
  const opponentMove = state.opponent.moves.find(
    ({ move, pp }) => move.id === opponentMoveId && pp > 0,
  );
  if (
    !playerMove ||
    playerMove.pp < 1 ||
    state.player.hp === 0 ||
    (opponentMoveId !== null && !opponentMove)
  )
    return state;
  const next = cloneState(state);
  next.turn += 1;
  const order = turnOrder(
    next.player.stats.speed,
    next.opponent.stats.speed,
    random(),
  );
  for (const actor of order) {
    const attacker = next[actor];
    const defender = actor === 'player' ? next.opponent : next.player;
    if (attacker.hp === 0 || defender.hp === 0) break;
    const moveId = actor === 'player' ? playerMoveId : opponentMoveId;
    const slot = attacker.moves.find(
      ({ move }) =>
        move.id === moveId &&
        attacker.moves.some(({ pp, move }) => move.id === moveId && pp > 0),
    );
    if (slot) attack(next, actor, slot, relations, random);
    if (defender.hp === 0) break;
  }
  settleBattle(next);
  return next;
}
