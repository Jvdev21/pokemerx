'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Swords } from 'lucide-react';
import Link from 'next/link';
import { ErrorState } from '@/components/ui/error-state';
import type { PreparedBattle } from '@/features/arena/arena-data';
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  type Difficulty,
} from '@/features/arena/battle-engine';
import type {
  CatalogEntry,
  CatalogPageItem,
} from '@/features/pokemon/catalog-data';
import { PokemonSprite } from '@/features/pokemon/pokemon-sprite';
import { formatPokemonNumber } from '@/features/pokemon/pokemon-visual';
import { TypeBadge } from '@/features/pokemon/type-badge';

interface ArenaSetupProps {
  ready: boolean;
  favoritesCount: number;
  entriesCount: number;
  pageSize: number;
  page: ReturnType<
    typeof import('@/features/pokemon/catalog-utils').paginateCatalog
  >;
  gallery: UseQueryResult<CatalogPageItem[], Error>;
  index: UseQueryResult<CatalogEntry[], Error>;
  team: UseQueryResult<CatalogPageItem[], Error>;
  teamIds: number[];
  unlocked: Difficulty[];
  difficulty: Difficulty;
  starting: UseQueryResult<PreparedBattle, Error>;
  isStarting: boolean;
  onPageChange: (page: number) => void;
  onTeamToggle: (id: number) => void;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onStart: () => void;
  onStartRetry: () => void;
  onCancelStart: () => void;
}

export function ArenaSetup({
  ready,
  favoritesCount,
  entriesCount,
  pageSize,
  page,
  gallery,
  index,
  team,
  teamIds,
  unlocked,
  difficulty,
  starting,
  isStarting,
  onPageChange,
  onTeamToggle,
  onDifficultyChange,
  onStart,
  onStartRetry,
  onCancelStart,
}: ArenaSetupProps) {
  const complete =
    teamIds.length === 3 &&
    team.data?.length === 3 &&
    team.data.every(({ pokemon }) => Boolean(pokemon));
  return (
    <section className="arena-page" aria-labelledby="arena-title">
      <header className="arena-heading">
        <span className="arena-heading-icon" aria-hidden="true">
          <Swords size={22} />
        </span>
        <div>
          <h1 id="arena-title">PokéMERX Arena</h1>
          <p>
            Uma simulação recreativa de batalha por turnos. Escolha três
            favoritos para sua equipe.
          </p>
        </div>
      </header>
      {!ready ? (
        <p className="arena-notice" aria-busy="true">
          Carregando seus favoritos...
        </p>
      ) : favoritesCount < 3 ? (
        <div className="arena-notice">
          <p>
            Você precisa de mais {3 - favoritesCount}{' '}
            {3 - favoritesCount === 1 ? 'favorito' : 'favoritos'} para formar
            uma equipe de três.
          </p>
          <Link className="arena-primary" href="/pokedex">
            Explorar Pokédex
          </Link>
        </div>
      ) : index.isError ? (
        <ErrorState
          message={index.error.message}
          onRetry={() => void index.refetch()}
        />
      ) : (
        <div className="arena-setup-grid">
          <section
            className="arena-collection"
            aria-label="Coleção de favoritos"
          >
            <div className="arena-section-heading">
              <h2>
                Seus favoritos <span>({favoritesCount})</span>
              </h2>
              {page.totalPages > 1 && (
                <nav
                  className="favorites-pagination"
                  aria-label="Páginas da coleção da Arena"
                >
                  <button
                    type="button"
                    aria-label="Página anterior"
                    disabled={page.currentPage === 1}
                    onClick={() => onPageChange(page.currentPage - 1)}
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <span>
                    {page.currentPage} / {page.totalPages}
                  </span>
                  <button
                    type="button"
                    aria-label="Próxima página"
                    disabled={page.currentPage === page.totalPages}
                    onClick={() => onPageChange(page.currentPage + 1)}
                  >
                    <ChevronRight size={17} />
                  </button>
                </nav>
              )}
            </div>
            <div className="arena-favorite-box" aria-busy={gallery.isPending}>
              {index.isPending || gallery.isPending ? (
                <div
                  className="favorite-sprite-grid arena-selection-grid"
                  aria-hidden="true"
                >
                  {Array.from(
                    { length: page.items.length || pageSize },
                    (_, number) => (
                      <span
                        key={number}
                        className="favorite-sprite-skeleton skeleton"
                      />
                    ),
                  )}
                </div>
              ) : gallery.isError ? (
                <ErrorState
                  message={gallery.error.message}
                  onRetry={() => void gallery.refetch()}
                />
              ) : entriesCount === 0 ? (
                <p>
                  Os favoritos salvos não estão disponíveis no catálogo atual.
                </p>
              ) : (
                <div className="favorite-sprite-grid arena-selection-grid">
                  {gallery.data?.map(({ entry, pokemon, error }) =>
                    pokemon ? (
                      <button
                        key={entry.id}
                        type="button"
                        className="favorite-sprite"
                        data-selected={teamIds.includes(entry.id)}
                        aria-pressed={teamIds.includes(entry.id)}
                        aria-label={`${teamIds.includes(entry.id) ? 'Remover' : 'Adicionar'} ${pokemon.name} ${teamIds.includes(entry.id) ? 'da' : 'à'} equipe, ${formatPokemonNumber(entry.id)}`}
                        disabled={
                          !teamIds.includes(entry.id) && teamIds.length === 3
                        }
                        onClick={() => onTeamToggle(entry.id)}
                      >
                        <PokemonSprite pokemon={pokemon} />
                        <span
                          className="favorite-sprite-name"
                          aria-hidden="true"
                        >
                          {pokemon.name}
                        </span>
                      </button>
                    ) : (
                      <div
                        key={entry.id}
                        className="favorite-sprite-error"
                        role="alert"
                      >
                        {error?.message ?? 'Pokémon indisponível.'}
                        <button
                          type="button"
                          onClick={() => void gallery.refetch()}
                        >
                          Tentar novamente
                        </button>
                      </div>
                    ),
                  )}
                </div>
              )}
            </div>
          </section>
          <section
            className="arena-preparation"
            aria-label="Preparação da batalha"
          >
            <h2>
              Equipe <span aria-live="polite">({teamIds.length}/3)</span>
            </h2>
            <div className="arena-team-slots">
              {[0, 1, 2].map((slot) => {
                const id = teamIds[slot];
                const item = team.data?.find(({ entry }) => entry.id === id);
                const pokemon = item?.pokemon;
                return (
                  <div className="arena-team-slot" key={slot}>
                    <span className="arena-team-number">{slot + 1}</span>
                    {pokemon ? (
                      <>
                        <PokemonSprite pokemon={pokemon} />
                        <div>
                          <strong>{pokemon.name}</strong>
                          <div className="type-row">
                            {pokemon.types.map(({ type }) => (
                              <TypeBadge key={type.name} type={type.name} />
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remover ${pokemon.name} da equipe`}
                          onClick={() => onTeamToggle(id)}
                        >
                          ×
                        </button>
                      </>
                    ) : id ? (
                      <span>
                        {item?.error || team.isError
                          ? 'Indisponível'
                          : 'Carregando...'}
                      </span>
                    ) : (
                      <span>Espaço livre</span>
                    )}
                  </div>
                );
              })}
            </div>
            {team.isError && (
              <ErrorState
                message={team.error.message}
                onRetry={() => void team.refetch()}
              />
            )}
            {team.data?.some(({ error }) => error) && (
              <ErrorState
                message="Não foi possível carregar um integrante da equipe."
                onRetry={() => void team.refetch()}
              />
            )}
            <fieldset className="arena-difficulties">
              <legend>Dificuldade</legend>
              {DIFFICULTIES.map((level) => (
                <label key={level} data-selected={difficulty === level}>
                  <input
                    type="radio"
                    name="arena-difficulty"
                    value={level}
                    checked={difficulty === level}
                    disabled={!unlocked.includes(level)}
                    onChange={() => onDifficultyChange(level)}
                  />
                  {DIFFICULTY_LABELS[level]}
                  {!unlocked.includes(level) ? ' 🔒' : ''}
                </label>
              ))}
            </fieldset>
            {isStarting && (
              <div className="arena-start-status" role="status">
                {starting.isError ? (
                  <>
                    <p role="alert">{starting.error.message}</p>
                    <button type="button" onClick={onStartRetry}>
                      Tentar novamente
                    </button>
                    <button type="button" onClick={onCancelStart}>
                      Voltar à preparação
                    </button>
                  </>
                ) : (
                  <p aria-busy="true">
                    Preparando as equipes e os ataques da PokéAPI...
                  </p>
                )}
              </div>
            )}
            <button
              type="button"
              className="arena-primary"
              disabled={!complete || isStarting}
              onClick={onStart}
            >
              Iniciar batalha
            </button>
          </section>
        </div>
      )}
    </section>
  );
}
