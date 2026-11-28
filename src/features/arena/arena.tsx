'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { ArenaBattle } from '@/features/arena/arena-battle';
import { ArenaSetup } from '@/features/arena/arena-setup';
import { prepareBattle } from '@/features/arena/arena-data';
import {
  chooseOpponentMove,
  DIFFICULTIES,
  nextDifficulty,
  resolveTurn,
  switchPlayer,
  toggleTeamMember,
  unlockedAfterBattle,
  type BattleState,
  type Difficulty,
} from '@/features/arena/battle-engine';
import {
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import { paginateCatalog } from '@/features/pokemon/catalog-utils';
import { usePreferences } from '@/features/profile/preferences';
import { queryKeys } from '@/services/query-keys';
import type { Move, PokemonType } from '@/types/pokemon';

const PROGRESS_KEY = 'pokemerx.arena.progress';

export function parseArenaProgress(value: string | null): Difficulty[] {
  if (!value) return ['easy'];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return ['easy'];
    const count = DIFFICULTIES.findIndex(
      (difficulty) => !parsed.includes(difficulty),
    );
    return DIFFICULTIES.slice(
      0,
      count < 0 ? DIFFICULTIES.length : Math.max(1, count),
    );
  } catch {
    return ['easy'];
  }
}

export function opponentChoice(
  battle: BattleState,
  relations: Record<string, PokemonType>,
  difficulty: Difficulty,
) {
  const moves = battle.opponent.moves.filter(({ pp }) => pp > 0);
  if (!moves.length) return null;
  if (difficulty === 'easy')
    return chooseOpponentMove(battle.opponent, Math.random())?.id ?? null;
  if (difficulty === 'normal')
    return moves[Math.floor(Math.random() * moves.length)]?.move.id ?? null;
  const scored = moves.map(({ move }) => {
    const defending = battle.player.pokemon.types.map(({ type }) => type.name);
    const relation = relations[move.type.name];
    const factor = relation
      ? defending.reduce((score, name) => {
          if (
            relation.damage_relations.no_damage_to.some(
              (type) => type.name === name,
            )
          )
            return 0;
          if (
            relation.damage_relations.double_damage_to.some(
              (type) => type.name === name,
            )
          )
            return score * 2;
          if (
            relation.damage_relations.half_damage_to.some(
              (type) => type.name === name,
            )
          )
            return score / 2;
          return score;
        }, 1)
      : 1;
    return {
      move,
      score:
        factor *
        (difficulty === 'master'
          ? (move.power ?? 0) * ((move.accuracy ?? 100) / 100)
          : 1),
    };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.move.id ?? null;
}

export function Arena() {
  const client = useQueryClient();
  const { ready, favorites, reducedMotion } = usePreferences();
  const [pageNumber, setPageNumber] = useState(1);
  const [teamIds, setTeamIds] = useState<number[]>([]);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [unlocked, setUnlocked] = useState<Difficulty[]>(['easy']);
  const [progressReady, setProgressReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<'setup' | 'loading'>('setup');
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [newlyUnlocked, setNewlyUnlocked] = useState<Difficulty | null>(null);
  const [animating, setAnimating] = useState(false);
  const actionLock = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const readProgress = () => {
      try {
        setUnlocked(parseArenaProgress(localStorage.getItem(PROGRESS_KEY)));
      } catch {
        setUnlocked(['easy']);
      }
      setProgressReady(true);
    };
    readProgress();
    window.addEventListener('storage', readProgress);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      window.removeEventListener('storage', readProgress);
    };
  }, []);

  const index = useQuery({
    queryKey: queryKeys.catalogIndex(),
    queryFn: ({ signal }) => loadCatalogIndex(signal),
    enabled: ready && favorites.length > 0,
  });
  const favoriteIds = new Set(favorites);
  const selectedTeamIds = teamIds.filter((id) => favoriteIds.has(id));
  const entries = index.data?.filter(({ id }) => favoriteIds.has(id)) ?? [];
  const page = paginateCatalog(entries, pageNumber, 18);
  const gallery = useQuery({
    queryKey: queryKeys.catalogPage(
      page.items.map(({ pokemonId }) => pokemonId),
    ),
    queryFn: ({ signal }) => loadCatalogPage(page.items, client, signal),
    enabled: phase === 'setup' && page.items.length > 0,
  });
  const teamEntries = selectedTeamIds.flatMap((id) => {
    const entry = entries.find((candidate) => candidate.id === id);
    return entry ? [entry] : [];
  });
  const team = useQuery({
    queryKey: queryKeys.catalogPage(
      teamEntries.map(({ pokemonId }) => pokemonId),
    ),
    queryFn: ({ signal }) => loadCatalogPage(teamEntries, client, signal),
    enabled: teamEntries.length > 0,
  });
  const teamPokemon =
    team.data?.flatMap(({ pokemon }) => (pokemon ? [pokemon] : [])) ?? [];
  const starting = useQuery({
    queryKey: ['arena', 'start', selectedTeamIds, difficulty, attempt],
    queryFn: ({ signal }) =>
      prepareBattle(teamPokemon, difficulty, client, signal),
    enabled:
      phase === 'loading' &&
      selectedTeamIds.length === 3 &&
      teamPokemon.length === 3,
    retry: false,
  });
  const prepared = phase === 'loading' ? starting.data : undefined;
  const activeBattle = prepared ? (battle ?? prepared.state) : null;

  function finishAction(action: (state: BattleState) => BattleState) {
    if (
      !activeBattle ||
      actionLock.current ||
      activeBattle.result !== 'playing'
    )
      return;
    actionLock.current = true;
    setAnimating(true);
    const finish = () => {
      const next = action(activeBattle);
      setBattle(next);
      if (next.result === 'won') {
        const levels = unlockedAfterBattle(unlocked, difficulty, next.result);
        if (levels !== unlocked) {
          setNewlyUnlocked(nextDifficulty(difficulty));
          setUnlocked(levels);
          try {
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(levels));
          } catch {
            /* The current session can continue. */
          }
        }
      }
      setAnimating(false);
      actionLock.current = false;
      timer.current = null;
    };
    if (reducedMotion) finish();
    else timer.current = setTimeout(finish, 420);
  }

  function playMove(move: Move) {
    if (!prepared || !activeBattle) return;
    const opponentMove = opponentChoice(
      activeBattle,
      prepared.relations,
      difficulty,
    );
    finishAction((state) =>
      resolveTurn(
        state,
        move.id,
        opponentMove,
        prepared.relations,
        Math.random,
      ),
    );
  }

  function switchMember(index: number) {
    if (!prepared || !activeBattle) return;
    const opponentMove = opponentChoice(
      activeBattle,
      prepared.relations,
      difficulty,
    );
    finishAction((state) =>
      switchPlayer(state, index, opponentMove, prepared.relations, Math.random),
    );
  }

  function leaveBattle() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    actionLock.current = false;
    setAnimating(false);
    setPhase('setup');
    setBattle(null);
    setNewlyUnlocked(null);
  }

  if (activeBattle && prepared)
    return (
      <ArenaBattle
        battle={activeBattle}
        difficulty={difficulty}
        nextUnlocked={activeBattle.result === 'won' ? newlyUnlocked : null}
        animating={animating}
        reducedMotion={reducedMotion}
        onMove={playMove}
        onSwitch={switchMember}
        onExit={leaveBattle}
        onReplay={() => {
          setNewlyUnlocked(null);
          setBattle(prepared.state);
        }}
        onChooseAnother={leaveBattle}
      />
    );

  return (
    <ArenaSetup
      ready={ready && progressReady}
      favoritesCount={favorites.length}
      entriesCount={entries.length}
      page={page}
      gallery={gallery}
      index={index}
      team={team}
      teamIds={selectedTeamIds}
      unlocked={unlocked}
      difficulty={difficulty}
      starting={starting}
      isStarting={phase === 'loading'}
      onPageChange={setPageNumber}
      onTeamToggle={(id) =>
        setTeamIds((current) =>
          toggleTeamMember(
            current.filter((member) => favoriteIds.has(member)),
            id,
          ),
        )
      }
      onDifficultyChange={setDifficulty}
      onStart={() => {
        setBattle(null);
        setNewlyUnlocked(null);
        setAttempt((current) => current + 1);
        setPhase('loading');
      }}
      onStartRetry={() => setAttempt((current) => current + 1)}
      onCancelStart={() => setPhase('setup')}
    />
  );
}
