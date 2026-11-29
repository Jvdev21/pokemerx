'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Pencil, Star, Swords } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/components/ui/error-state';
import {
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import { paginateCatalog } from '@/features/pokemon/catalog-utils';
import { PokemonSprite } from '@/features/pokemon/pokemon-sprite';
import { formatPokemonNumber } from '@/features/pokemon/pokemon-visual';
import { TypeBadge } from '@/features/pokemon/type-badge';
import { BadgeCollection } from '@/features/profile/badges';
import { usePreferences } from '@/features/profile/preferences';
import { TrainerAvatar } from '@/features/profile/trainer-avatar';
import { AVATARS, TRAINER_THEMES } from '@/features/profile/trainer-profile';
import { queryKeys } from '@/services/query-keys';

const AVATAR_NAMES = { red: 'Vermelho', blue: 'Azul', green: 'Verde' } as const;
const THEME_NAMES = {
  valor: 'Valor',
  mystic: 'Mystic',
  instinct: 'Instinct',
} as const;

export default function ProfilePage() {
  const client = useQueryClient();
  const {
    ready,
    trainerName,
    saveTrainerName,
    avatar,
    saveAvatar,
    theme,
    saveTheme,
    favorites,
    teamIds,
    toggleTeamPokemon,
    arenaWins,
    arenaLosses,
    badges,
    unlocked,
  } = usePreferences();
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [nameSaved, setNameSaved] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [pickerOpen, setPickerOpen] = useState(false);
  const index = useQuery({
    queryKey: queryKeys.catalogIndex(),
    queryFn: ({ signal }) => loadCatalogIndex(signal),
    enabled:
      ready && favorites.length > 0 && (teamIds.length > 0 || pickerOpen),
  });
  const favoriteIds = new Set(favorites);
  const entries = index.data?.filter(({ id }) => favoriteIds.has(id)) ?? [];
  const page = paginateCatalog(entries, pageNumber, 18);
  const gallery = useQuery({
    queryKey: queryKeys.catalogPage(
      page.items.map(({ pokemonId }) => pokemonId),
    ),
    queryFn: ({ signal }) => loadCatalogPage(page.items, client, signal),
    enabled: pickerOpen && page.items.length > 0,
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

  function submitName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveTrainerName(nameDraft ?? trainerName ?? '');
    setNameDraft(null);
    setNameSaved(true);
  }

  return (
    <section className="profile-page" aria-labelledby="profile-title">
      <header className="profile-heading">
        <h1 id="profile-title">Cartão do treinador</h1>
        <p>Seu perfil é salvo somente neste navegador.</p>
      </header>
      {!ready ? (
        <p aria-busy="true">Carregando perfil...</p>
      ) : (
        <>
          <div className="profile-overview">
            <section
              className="profile-identity"
              data-theme={theme}
              aria-label="Identidade do treinador"
            >
              <TrainerAvatar avatar={avatar} className="profile-avatar" />
              <div className="profile-identity-copy">
                <span>Treinador</span>
                <h2>{trainerName || 'Sem nome'}</h2>
                <p>PokéMERX · Explore. Descubra. Evolua.</p>
              </div>
              <form
                id="trainer-name"
                className="profile-name-form"
                onSubmit={submitName}
              >
                <label htmlFor="profile-name">Nome do treinador</label>
                <div>
                  <input
                    id="profile-name"
                    maxLength={32}
                    value={nameDraft ?? trainerName ?? ''}
                    onChange={(event) => {
                      setNameDraft(event.target.value);
                      setNameSaved(false);
                    }}
                    placeholder="Seu nome"
                  />
                  <button type="submit">
                    <Pencil size={16} aria-hidden="true" /> Salvar
                  </button>
                </div>
                {nameSaved && <small role="status">Nome atualizado.</small>}
              </form>
              <fieldset className="profile-avatar-choices">
                <legend>Aparência do treinador</legend>
                {AVATARS.map((option) => (
                  <label key={option} data-selected={avatar === option}>
                    <input
                      type="radio"
                      name="trainer-avatar"
                      value={option}
                      checked={avatar === option}
                      onChange={() => saveAvatar(option)}
                    />
                    <TrainerAvatar avatar={option} />
                    <span>{AVATAR_NAMES[option]}</span>
                  </label>
                ))}
              </fieldset>
              <fieldset className="profile-theme-choices">
                <legend>Identidade visual do treinador</legend>
                {TRAINER_THEMES.map((option) => (
                  <label
                    key={option}
                    data-theme={option}
                    data-selected={theme === option}
                  >
                    <input
                      type="radio"
                      name="trainer-theme"
                      value={option}
                      checked={theme === option}
                      onChange={() => saveTheme(option)}
                    />
                    <span>{THEME_NAMES[option]}</span>
                  </label>
                ))}
              </fieldset>
            </section>
            <div className="profile-progress">
              <div className="profile-counters">
                <p>
                  <Star size={18} aria-hidden="true" />
                  <strong>{favorites.length}</strong>
                  <span>Favoritos</span>
                </p>
                <p>
                  <Swords size={18} aria-hidden="true" />
                  <strong>{arenaWins}</strong>
                  <span>Vitórias</span>
                </p>
                <p>
                  <Swords size={18} aria-hidden="true" />
                  <strong>{arenaLosses}</strong>
                  <span>Derrotas</span>
                </p>
              </div>
              <h2>Insígnias ({badges.length}/4)</h2>
              <BadgeCollection earned={badges} />
              <p className="profile-unlocked">
                Dificuldades disponíveis:{' '}
                {unlocked
                  .map(
                    (difficulty) =>
                      ({
                        easy: 'Fácil',
                        normal: 'Normal',
                        hard: 'Difícil',
                        master: 'Mestre',
                      })[difficulty],
                  )
                  .join(', ')}
                .
              </p>
            </div>
          </div>
          <section
            className="profile-team"
            aria-labelledby="profile-team-title"
          >
            <div className="profile-team-heading">
              <h2 id="profile-team-title">Equipe atual ({teamIds.length}/3)</h2>
              <Link href="/arena">Ir para Arena</Link>
            </div>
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
                          onClick={() => toggleTeamPokemon(id)}
                        >
                          ×
                        </button>
                      </>
                    ) : id ? (
                      <span>
                        {index.isError || item?.error
                          ? 'Indisponível'
                          : 'Carregando'}{' '}
                        {formatPokemonNumber(id)}...
                      </span>
                    ) : (
                      <span>Espaço livre</span>
                    )}
                  </div>
                );
              })}
            </div>
            {teamIds.length < 3 && (
              <p role="status">
                Equipe incompleta: selecione {3 - teamIds.length}{' '}
                {3 - teamIds.length === 1 ? 'favorito' : 'favoritos'} antes da
                próxima batalha.
              </p>
            )}
            {teamIds.length > 0 && index.isError && (
              <ErrorState
                message={index.error.message}
                onRetry={() => void index.refetch()}
              />
            )}
            {team.isError && (
              <ErrorState
                message={team.error.message}
                onRetry={() => void team.refetch()}
              />
            )}
            {team.data?.some(({ error }) => error) && (
              <ErrorState
                message="Falha ao carregar um integrante."
                onRetry={() => void team.refetch()}
              />
            )}
            <details
              className="profile-team-picker"
              onToggle={(event) => setPickerOpen(event.currentTarget.open)}
            >
              <summary>Alterar equipe com favoritos</summary>
              {favorites.length === 0 ? (
                <p>
                  Você ainda não tem favoritos.{' '}
                  <Link href="/pokedex">Explorar Pokédex</Link>
                </p>
              ) : index.isError ? (
                <ErrorState
                  message={index.error.message}
                  onRetry={() => void index.refetch()}
                />
              ) : (
                <>
                  <div
                    className="arena-favorite-box"
                    aria-busy={gallery.isPending}
                  >
                    {gallery.isPending || index.isPending ? (
                      <p>Carregando coleção...</p>
                    ) : gallery.isError ? (
                      <ErrorState
                        message={gallery.error.message}
                        onRetry={() => void gallery.refetch()}
                      />
                    ) : (
                      <div className="favorite-sprite-grid">
                        {gallery.data?.map(({ entry, pokemon, error }) =>
                          pokemon ? (
                            <button
                              key={entry.id}
                              type="button"
                              className="favorite-sprite"
                              data-selected={teamIds.includes(entry.id)}
                              aria-pressed={teamIds.includes(entry.id)}
                              disabled={
                                !teamIds.includes(entry.id) &&
                                teamIds.length === 3
                              }
                              aria-label={`${teamIds.includes(entry.id) ? 'Remover' : 'Adicionar'} ${pokemon.name} ${teamIds.includes(entry.id) ? 'da' : 'à'} equipe`}
                              onClick={() => toggleTeamPokemon(entry.id)}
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
                              className="favorite-sprite-error"
                              role="alert"
                              key={entry.id}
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
                  {page.totalPages > 1 && (
                    <nav
                      className="favorites-pagination"
                      aria-label="Páginas dos favoritos"
                    >
                      <button
                        type="button"
                        disabled={page.currentPage === 1}
                        aria-label="Página anterior"
                        onClick={() => setPageNumber(page.currentPage - 1)}
                      >
                        <ChevronLeft size={17} />
                      </button>
                      <span>
                        {page.currentPage} / {page.totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={page.currentPage === page.totalPages}
                        aria-label="Próxima página"
                        onClick={() => setPageNumber(page.currentPage + 1)}
                      >
                        <ChevronRight size={17} />
                      </button>
                    </nav>
                  )}
                </>
              )}
            </details>
          </section>
        </>
      )}
    </section>
  );
}
