import type { QueryClient } from '@tanstack/react-query';
import {
  battleStatsFromPokemon,
  createBattleState,
  type BattleState,
  type Difficulty,
} from '@/features/arena/battle-engine';
import {
  getGenerationSpeciesIds,
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import {
  availableMoveVersions,
  describeLearnMethod,
  movesForVersion,
} from '@/features/pokemon/move-utils';
import { pokeApi } from '@/services/poke-api';
import { queryKeys } from '@/services/query-keys';
import type { Move, Pokemon, PokemonType } from '@/types/pokemon';

export interface ArenaMoveOption {
  move: Move;
  methods: string[];
}

export interface PreparedBattle {
  state: BattleState;
  relations: Record<string, PokemonType>;
}

const MAX_MOVE_LOOKUPS = 24;

export function isOffensiveMove(move: Move) {
  return (
    (move.damage_class.name === 'physical' ||
      move.damage_class.name === 'special') &&
    typeof move.power === 'number' &&
    move.power > 0 &&
    typeof move.accuracy === 'number' &&
    move.accuracy > 0 &&
    typeof move.pp === 'number' &&
    move.pp > 0
  );
}

export async function loadArenaMoves(
  pokemon: Pokemon,
  version: string,
  client: QueryClient,
  signal?: AbortSignal,
  lookupLimit = MAX_MOVE_LOOKUPS,
  resultLimit = 12,
): Promise<ArenaMoveOption[]> {
  const candidates = movesForVersion(pokemon.moves ?? [], version)
    .sort((a, b) => {
      const aLevel = Math.max(
        0,
        ...a.conditions
          .filter(
            ({ move_learn_method }) => move_learn_method.name === 'level-up',
          )
          .map(({ level_learned_at }) => level_learned_at),
      );
      const bLevel = Math.max(
        0,
        ...b.conditions
          .filter(
            ({ move_learn_method }) => move_learn_method.name === 'level-up',
          )
          .map(({ level_learned_at }) => level_learned_at),
      );
      return bLevel - aLevel;
    })
    .slice(0, lookupLimit);
  const found: ArenaMoveOption[] = [];
  let failures = 0;
  for (let index = 0; index < candidates.length; index += 4) {
    if (signal?.aborted)
      throw new DOMException('Consulta cancelada.', 'AbortError');
    const batch = candidates.slice(index, index + 4);
    const results = await Promise.all(
      batch.map(async ({ move, conditions }) => {
        try {
          const data = await client.fetchQuery({
            queryKey: queryKeys.move(move.url),
            queryFn: ({ signal: itemSignal }) =>
              pokeApi.moveFromUrl(move.url, signal ?? itemSignal),
          });
          return isOffensiveMove(data)
            ? {
                move: data,
                methods: [...new Set(conditions.map(describeLearnMethod))],
              }
            : null;
        } catch (error) {
          if (signal?.aborted) throw error;
          failures += 1;
          return null;
        }
      }),
    );
    found.push(
      ...results.filter((result): result is ArenaMoveOption => result !== null),
    );
    if (found.length >= resultLimit) break;
  }
  if (!found.length && failures > 0)
    throw new Error('Não foi possível consultar os ataques na PokéAPI.');
  return found;
}

const VERSION_PRIORITY = [
  'scarlet-violet',
  'sword-shield',
  'ultra-sun-ultra-moon',
  'sun-moon',
  'omega-ruby-alpha-sapphire',
  'x-y',
  'black-2-white-2',
  'black-white',
  'heartgold-soulsilver',
  'platinum',
  'diamond-pearl',
  'emerald',
  'firered-leafgreen',
  'ruby-sapphire',
  'crystal',
  'gold-silver',
  'red-blue',
];

export function selectArenaVersion(pokemon: Pokemon) {
  const names = new Set(
    availableMoveVersions(pokemon.moves ?? []).map(({ name }) => name),
  );
  return (
    VERSION_PRIORITY.find((name) => names.has(name)) ?? [...names][0] ?? null
  );
}

export function selectBattleMoves(options: ArenaMoveOption[]) {
  const sorted = [...options].sort(
    (a, b) => (b.move.power ?? 0) - (a.move.power ?? 0),
  );
  const selected: Move[] = [];
  for (const option of sorted) {
    if (selected.length === 4) break;
    if (!selected.some(({ type }) => type.name === option.move.type.name))
      selected.push(option.move);
  }
  for (const option of sorted) {
    if (selected.length === 4) break;
    if (!selected.some(({ id }) => id === option.move.id))
      selected.push(option.move);
  }
  return selected;
}

async function movesForBattle(
  pokemon: Pokemon,
  client: QueryClient,
  signal?: AbortSignal,
) {
  const version = selectArenaVersion(pokemon);
  if (!version)
    throw new Error(
      `${pokemon.name} não tem movimentos disponíveis na PokéAPI.`,
    );
  const options = await loadArenaMoves(
    pokemon,
    version,
    client,
    signal,
    20,
    10,
  );
  const moves = selectBattleMoves(options);
  if (!moves.length)
    throw new Error(`${pokemon.name} não tem ataques ofensivos disponíveis.`);
  return moves;
}

export async function prepareBattle(
  players: Pokemon[],
  difficulty: Difficulty,
  client: QueryClient,
  signal?: AbortSignal,
): Promise<PreparedBattle> {
  if (players.length !== 3 || new Set(players.map(({ id }) => id)).size !== 3)
    throw new Error('Escolha três Pokémon diferentes.');
  const entries = await client.fetchQuery({
    queryKey: queryKeys.catalogIndex(),
    queryFn: ({ signal: indexSignal }) =>
      loadCatalogIndex(signal ?? indexSignal),
  });
  const generations = await Promise.all(
    ['generation-i', 'generation-iv', 'generation-vii'].map((name) =>
      client.fetchQuery({
        queryKey: queryKeys.generation(name),
        queryFn: ({ signal: itemSignal }) =>
          pokeApi.generation(name, signal ?? itemSignal),
      }),
    ),
  );
  const excluded = new Set(players.map(({ id }) => id));
  const sample = generations.map(({ pokemon_species }) => {
    const ids = getGenerationSpeciesIds(pokemon_species);
    const pool = entries.filter(({ id }) => ids.has(id) && !excluded.has(id));
    return pool.sort(() => Math.random() - 0.5).slice(0, 5);
  });
  const loaded = await loadCatalogPage(sample.flat(), client, signal);
  const playerScore =
    players.reduce(
      (sum, pokemon) =>
        sum +
        Object.values(battleStatsFromPokemon(pokemon)).reduce(
          (a, b) => a + b,
          0,
        ),
      0,
    ) / 3;
  const ratios: Record<Difficulty, number> = {
    easy: 0.82,
    normal: 1,
    hard: 1.09,
    master: 1.17,
  };
  const target = playerScore * ratios[difficulty];
  const playerTeam = [];
  for (const pokemon of players)
    playerTeam.push({
      pokemon,
      moves: await movesForBattle(pokemon, client, signal),
    });
  const opponentTeam: { pokemon: Pokemon; moves: Move[] }[] = [];
  let offset = 0;
  for (let group = 0; group < 3; group += 1) {
    const groupItems = loaded.slice(offset, offset + sample[group].length);
    offset += sample[group].length;
    const ranked = groupItems
      .flatMap(({ pokemon }) => (pokemon ? [pokemon] : []))
      .flatMap((pokemon) => {
        try {
          return [
            {
              pokemon,
              score: Object.values(battleStatsFromPokemon(pokemon)).reduce(
                (a, b) => a + b,
                0,
              ),
            },
          ];
        } catch {
          return [];
        }
      })
      .sort((a, b) => {
        const chosenTypes = new Set(
          opponentTeam.flatMap(({ pokemon }) =>
            pokemon.types.map(({ type }) => type.name),
          ),
        );
        const score = ({
          pokemon,
          score,
        }: {
          pokemon: Pokemon;
          score: number;
        }) =>
          Math.abs(score - target) +
          (pokemon.types.some(({ type }) => chosenTypes.has(type.name))
            ? target * (difficulty === 'easy' ? 0.02 : 0.1)
            : 0);
        return score(a) - score(b);
      });
    let chosen: { pokemon: Pokemon; moves: Move[] } | null = null;
    for (const { pokemon } of ranked) {
      try {
        chosen = {
          pokemon,
          moves: await movesForBattle(pokemon, client, signal),
        };
        break;
      } catch (error) {
        if (signal?.aborted) throw error;
      }
    }
    if (!chosen)
      throw new Error(
        'Não foi possível montar uma equipe adversária. Tente novamente.',
      );
    opponentTeam.push(chosen);
  }
  const typeNames = new Set(
    [...playerTeam, ...opponentTeam].flatMap(({ moves }) =>
      moves.map(({ type }) => type.name),
    ),
  );
  const names = [...typeNames];
  const types: PokemonType[] = [];
  for (let index = 0; index < names.length; index += 4) {
    const batch = await Promise.all(
      names.slice(index, index + 4).map((name) =>
        client.fetchQuery({
          queryKey: queryKeys.type(name),
          queryFn: ({ signal: typeSignal }) =>
            pokeApi.type(name, signal ?? typeSignal),
        }),
      ),
    );
    types.push(...batch);
  }
  return {
    state: createBattleState(playerTeam, opponentTeam),
    relations: Object.fromEntries(types.map((type) => [type.name, type])),
  };
}
