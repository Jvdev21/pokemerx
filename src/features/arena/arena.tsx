'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArenaBattle } from '@/features/arena/arena-battle';
import { ArenaSetup } from '@/features/arena/arena-setup';
import { prepareBattle } from '@/features/arena/arena-data';
import {
  chooseOpponentMove,
  nextDifficulty,
  resolveTurn,
  switchPlayer,
  type BattleState,
  type Difficulty,
} from '@/features/arena/battle-engine';
import {
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import {
  pageAfterResize,
  paginateCatalog,
} from '@/features/pokemon/catalog-utils';
import { useResponsivePageSize } from '@/features/pokemon/use-responsive-page-size';
import { usePreferences } from '@/features/profile/preferences';
import { queryKeys } from '@/services/query-keys';
import type { Move, PokemonType } from '@/types/pokemon';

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
  const router = useRouter();
  const {
    ready,
    favorites,
    reducedMotion,
    teamIds,
    toggleTeamPokemon,
    unlocked,
    badges,
    recordArenaResult,
  } = usePreferences();
  const [pageNumber, setPageNumber] = useState(1);
  const { pageSize, ready: viewportReady } = useResponsivePageSize(
    (previousSize, nextSize) =>
      setPageNumber((current) =>
        pageAfterResize(current, previousSize, nextSize),
      ),
    12,
  );
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<'setup' | 'loading'>('setup');
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [newlyUnlocked, setNewlyUnlocked] = useState<Difficulty | null>(null);
  const [earnedBadge, setEarnedBadge] = useState<Difficulty | null>(null);
  const [animating, setAnimating] = useState(false);
  const actionLock = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingAction = useRef<(() => void) | null>(null);
  const [exitPrompt, setExitPrompt] = useState<
    'button' | 'link' | 'back' | null
  >(null);
  const destination = useRef<string | null>(null);
  const guardInstalled = useRef(false);
  const bypassBack = useRef(false);
  const continueButton = useRef<HTMLButtonElement>(null);
  const abandonButton = useRef<HTMLButtonElement>(null);
  const exitOrigin = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
      void client
        .cancelQueries({ queryKey: queryKeys.arenaStarts() })
        .then(() =>
          client.removeQueries({ queryKey: queryKeys.arenaStarts() }),
        );
    };
  }, [client]);

  const openExitPrompt = useCallback((action: 'button' | 'link' | 'back') => {
    exitOrigin.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setExitPrompt(action);
  }, []);

  function continueBattle() {
    setExitPrompt(null);
    exitOrigin.current?.focus();
    if (pendingAction.current)
      timer.current = setTimeout(pendingAction.current, 420);
  }

  const index = useQuery({
    queryKey: queryKeys.catalogIndex(),
    queryFn: ({ signal }) => loadCatalogIndex(signal),
    enabled: ready && favorites.length > 0,
  });
  const favoriteIds = new Set(favorites);
  const entries = index.data?.filter(({ id }) => favoriteIds.has(id)) ?? [];
  const page = paginateCatalog(entries, pageNumber, pageSize);
  const gallery = useQuery({
    queryKey: queryKeys.catalogPage(
      page.items.map(({ pokemonId }) => pokemonId),
    ),
    queryFn: ({ signal }) => loadCatalogPage(page.items, client, signal),
    enabled: phase === 'setup' && viewportReady && page.items.length > 0,
  });
  const teamEntries = teamIds.flatMap((id) => {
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
  const battleQueryKey = queryKeys.arenaStart(teamIds, difficulty, attempt);
  const starting = useQuery({
    queryKey: battleQueryKey,
    queryFn: ({ signal }) =>
      prepareBattle(teamPokemon, difficulty, client, signal),
    enabled:
      phase === 'loading' && teamIds.length === 3 && teamPokemon.length === 3,
    retry: false,
  });
  const prepared = phase === 'loading' ? starting.data : undefined;
  const activeBattle = prepared ? (battle ?? prepared.state) : null;
  const isPlaying = activeBattle?.result === 'playing';

  useEffect(() => {
    if (!isPlaying) return;
    if (!guardInstalled.current) {
      window.history.pushState(
        { pokemerxArenaGuard: true },
        '',
        window.location.href,
      );
      guardInstalled.current = true;
    }
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const onClick = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href]');
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target ||
        anchor.hasAttribute('download')
      )
        return;
      const url = new URL(anchor.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        url.pathname === window.location.pathname
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      destination.current = `${url.pathname}${url.search}${url.hash}`;
      openExitPrompt('link');
    };
    const onPopState = () => {
      if (bypassBack.current) return;
      window.history.pushState(
        { pokemerxArenaGuard: true },
        '',
        window.location.href,
      );
      openExitPrompt('back');
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPopState);
    };
  }, [isPlaying, openExitPrompt]);

  useEffect(() => {
    if (exitPrompt) continueButton.current?.focus();
  }, [exitPrompt]);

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
      if (next.result !== 'playing') {
        if (next.result === 'won' && !badges.includes(difficulty)) {
          setEarnedBadge(difficulty);
          setNewlyUnlocked(nextDifficulty(difficulty));
        }
        recordArenaResult(difficulty, next.result);
      }
      setAnimating(false);
      actionLock.current = false;
      timer.current = null;
      pendingAction.current = null;
    };
    pendingAction.current = finish;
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
    pendingAction.current = null;
    actionLock.current = false;
    setAnimating(false);
    setPhase('setup');
    setBattle(null);
    setNewlyUnlocked(null);
    setEarnedBadge(null);
    guardInstalled.current = false;
    void client
      .cancelQueries({ queryKey: battleQueryKey, exact: true })
      .then(() =>
        client.removeQueries({ queryKey: battleQueryKey, exact: true }),
      );
  }

  function confirmExit() {
    const action = exitPrompt;
    setExitPrompt(null);
    leaveBattle();
    if (action === 'link' && destination.current)
      router.push(destination.current);
    if (action === 'back') {
      bypassBack.current = true;
      if (window.history.length > 2) window.history.go(-2);
      else router.replace('/');
    }
    destination.current = null;
  }

  if (activeBattle && prepared)
    return (
      <>
        <ArenaBattle
          battle={activeBattle}
          difficulty={difficulty}
          nextUnlocked={activeBattle.result === 'won' ? newlyUnlocked : null}
          earnedBadge={activeBattle.result === 'won' ? earnedBadge : null}
          animating={animating}
          reducedMotion={reducedMotion}
          onMove={playMove}
          onSwitch={switchMember}
          onExit={() => (isPlaying ? openExitPrompt('button') : leaveBattle())}
          onReplay={() => {
            setNewlyUnlocked(null);
            setEarnedBadge(null);
            setBattle(prepared.state);
          }}
          onChooseAnother={leaveBattle}
        />
        {exitPrompt && (
          <div className="arena-exit-overlay" role="presentation">
            <section
              className="arena-exit-dialog"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="arena-exit-title"
              aria-describedby="arena-exit-description"
              onKeyDown={(event) => {
                if (event.key === 'Escape') continueBattle();
                if (
                  event.key === 'Tab' &&
                  event.shiftKey &&
                  document.activeElement === continueButton.current
                ) {
                  event.preventDefault();
                  abandonButton.current?.focus();
                }
                if (
                  event.key === 'Tab' &&
                  !event.shiftKey &&
                  document.activeElement === abandonButton.current
                ) {
                  event.preventDefault();
                  continueButton.current?.focus();
                }
              }}
            >
              <h2 id="arena-exit-title">Batalha em andamento</h2>
              <p id="arena-exit-description">
                Deseja abandonar a batalha? O progresso deste confronto será
                perdido. Seus favoritos, equipe e insígnias serão preservados.
              </p>
              <div>
                <button
                  ref={continueButton}
                  type="button"
                  onClick={continueBattle}
                >
                  Continuar batalha
                </button>
                <button ref={abandonButton} type="button" onClick={confirmExit}>
                  Abandonar batalha
                </button>
              </div>
            </section>
          </div>
        )}
      </>
    );

  return (
    <ArenaSetup
      ready={ready}
      favoritesCount={favorites.length}
      entriesCount={entries.length}
      pageSize={pageSize}
      page={page}
      gallery={gallery}
      index={index}
      team={team}
      teamIds={teamIds}
      unlocked={unlocked}
      difficulty={difficulty}
      starting={starting}
      isStarting={phase === 'loading'}
      onPageChange={setPageNumber}
      onTeamToggle={toggleTeamPokemon}
      onDifficultyChange={setDifficulty}
      onStart={() => {
        setBattle(null);
        setNewlyUnlocked(null);
        setEarnedBadge(null);
        setAttempt((current) => current + 1);
        setPhase('loading');
      }}
      onStartRetry={() => {
        void client
          .cancelQueries({ queryKey: battleQueryKey, exact: true })
          .then(() =>
            client.removeQueries({ queryKey: battleQueryKey, exact: true }),
          );
        setAttempt((current) => current + 1);
      }}
      onCancelStart={() => {
        setPhase('setup');
        void client
          .cancelQueries({ queryKey: battleQueryKey, exact: true })
          .then(() =>
            client.removeQueries({ queryKey: battleQueryKey, exact: true }),
          );
      }}
    />
  );
}
