'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, SlidersHorizontal, Trophy, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import {
  getGenerationSpeciesIds,
  getPokemonTypeIds,
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import { CatalogPagination } from '@/features/pokemon/catalog-pagination';
import {
  filterCatalog,
  paginateCatalog,
  validateCatalogOptions,
} from '@/features/pokemon/catalog-utils';
import {
  PokemonCard,
  PokemonCardSkeleton,
} from '@/features/pokemon/pokemon-card';
import { PokemonDetailArea } from '@/features/pokemon/pokemon-detail-area';
import { translatePokemonType } from '@/features/pokemon/pokemon-visual';
import { useCatalogUrl } from '@/features/pokemon/use-catalog-url';
import { useCatalogPageSize } from '@/features/pokemon/use-responsive-page-size';
import { usePreferences } from '@/features/profile/preferences';
import { listAllPokeApiResources, pokeApi } from '@/services/poke-api';
import { queryKeys } from '@/services/query-keys';

function generationLabel(name: string) {
  return `Geração ${name.replace('generation-', '').toUpperCase()}`;
}

export function PokemonCatalog() {
  const queryClient = useQueryClient();
  const { favorites, toggleFavorite } = usePreferences();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { params, inputRef, onSearchInput, change, replaceCanonical } =
    useCatalogUrl();
  const { pageSize, ready: viewportReady } =
    useCatalogPageSize(replaceCanonical);

  const catalog = useQuery({
    queryKey: queryKeys.catalogIndex(),
    queryFn: ({ signal }) => loadCatalogIndex(signal),
  });
  const types = useQuery({
    queryKey: queryKeys.types(),
    queryFn: ({ signal }) => listAllPokeApiResources('type', signal),
  });
  const generations = useQuery({
    queryKey: queryKeys.generations(),
    queryFn: ({ signal }) => listAllPokeApiResources('generation', signal),
  });

  const validated = validateCatalogOptions(
    params,
    types.data ?? [],
    generations.data ?? [],
  );
  const activeType = validated.type;
  const activeGeneration = validated.generation;
  const typeMembers = useQuery({
    queryKey: queryKeys.type(activeType),
    queryFn: ({ signal }) => pokeApi.type(activeType, signal),
    enabled: Boolean(activeType),
  });
  const generationMembers = useQuery({
    queryKey: queryKeys.generation(activeGeneration),
    queryFn: ({ signal }) => pokeApi.generation(activeGeneration, signal),
    enabled: Boolean(activeGeneration),
  });

  const loadError =
    catalog.error ??
    types.error ??
    generations.error ??
    (activeType ? typeMembers.error : null) ??
    (activeGeneration ? generationMembers.error : null);
  const ready =
    catalog.isSuccess &&
    types.isSuccess &&
    generations.isSuccess &&
    (!activeType || typeMembers.isSuccess) &&
    (!activeGeneration || generationMembers.isSuccess);
  const typeIds = typeMembers.data
    ? getPokemonTypeIds(typeMembers.data.pokemon)
    : undefined;
  const generationIds = generationMembers.data
    ? getGenerationSpeciesIds(generationMembers.data.pokemon_species)
    : undefined;
  const filtered = ready
    ? filterCatalog(catalog.data, params.q, typeIds, generationIds)
    : [];
  const gymTargets = typeMembers.data?.damage_relations.double_damage_to
    .slice(0, 3)
    .map(({ name }) => translatePokemonType(name));
  const page = paginateCatalog(filtered, params.page, pageSize);
  const pageDetails = useQuery({
    queryKey: queryKeys.catalogPage(
      page.items.map(({ pokemonId }) => pokemonId),
    ),
    queryFn: ({ signal }) => loadCatalogPage(page.items, queryClient, signal),
    enabled: ready && viewportReady && page.items.length > 0,
  });
  const allCardsFailed =
    pageDetails.data?.length === page.items.length &&
    pageDetails.data.every(({ error }) => Boolean(error));
  const activeFilters = Boolean(params.q || activeType || activeGeneration);

  useEffect(() => {
    if (!ready || !viewportReady) return;
    replaceCanonical(
      {
        q: params.q,
        type: activeType,
        generation: activeGeneration,
        page: page.currentPage,
      },
      true,
    );
  }, [
    ready,
    viewportReady,
    params.q,
    activeType,
    activeGeneration,
    page.currentPage,
    replaceCanonical,
  ]);

  function selectPokemon(id: number) {
    setSelectedId(id);
  }

  function closeDetails() {
    if (dialogRef.current?.open) dialogRef.current.close();
    setSelectedId(null);
  }

  function retry() {
    if (catalog.isError) void catalog.refetch();
    if (types.isError) void types.refetch();
    if (generations.isError) void generations.refetch();
    if (activeType && typeMembers.isError) void typeMembers.refetch();
    if (activeGeneration && generationMembers.isError)
      void generationMembers.refetch();
    if (pageDetails.isError || allCardsFailed) void pageDetails.refetch();
  }

  const loading =
    !loadError && (!ready || (page.total > 0 && pageDetails.isPending));
  const pageError = pageDetails.isError
    ? pageDetails.error
    : allCardsFailed
      ? new Error('Não foi possível carregar os Pokémon desta página.')
      : null;

  return (
    <div className="catalog-layout">
      <section className="catalog-panel" aria-labelledby="catalog-title">
        <div className="catalog-toolbar" id="catalog-filters">
          <div className="search-field">
            <Search size={20} aria-hidden="true" />
            <label className="sr-only" htmlFor="pokemon-search">
              Buscar por nome ou número
            </label>
            <input
              ref={inputRef}
              id="pokemon-search"
              type="search"
              maxLength={80}
              defaultValue={params.q}
              onInput={onSearchInput}
              placeholder="Buscar por nome ou número..."
            />
          </div>
          <div className="filter-field">
            <SlidersHorizontal size={19} aria-hidden="true" />
            <label className="sr-only" htmlFor="type-filter">
              Filtrar por tipo
            </label>
            <select
              id="type-filter"
              value={activeType}
              disabled={!types.isSuccess}
              onChange={(event) => change({ type: event.target.value })}
            >
              <option value="">Tipo: Todos</option>
              {types.data
                ?.toSorted((a, b) =>
                  translatePokemonType(a.name).localeCompare(
                    translatePokemonType(b.name),
                    'pt-BR',
                  ),
                )
                .map(({ name }) => (
                  <option key={name} value={name}>
                    {translatePokemonType(name)}
                  </option>
                ))}
            </select>
          </div>
          <div className="filter-field">
            <Trophy size={19} aria-hidden="true" />
            <label className="sr-only" htmlFor="generation-filter">
              Filtrar por geração
            </label>
            <select
              id="generation-filter"
              value={activeGeneration}
              disabled={!generations.isSuccess}
              onChange={(event) => change({ generation: event.target.value })}
            >
              <option value="">Geração: Todas</option>
              {generations.data?.map(({ name }) => (
                <option key={name} value={name}>
                  {generationLabel(name)}
                </option>
              ))}
            </select>
          </div>
        </div>
        {activeFilters && (
          <div className="active-filters" aria-label="Filtros ativos">
            {params.q && (
              <button type="button" onClick={() => change({ q: '' })}>
                Busca: {params.q} <X size={14} aria-hidden="true" />
              </button>
            )}
            {activeType && (
              <button type="button" onClick={() => change({ type: '' })}>
                {translatePokemonType(activeType)}{' '}
                <X size={14} aria-hidden="true" />
              </button>
            )}
            {activeGeneration && (
              <button type="button" onClick={() => change({ generation: '' })}>
                {generationLabel(activeGeneration)}{' '}
                <X size={14} aria-hidden="true" />
              </button>
            )}
            <Button
              variant="secondary"
              className="clear-filters"
              onClick={() => change({ q: '', type: '', generation: '' })}
            >
              Limpar filtros
            </Button>
          </div>
        )}
        {activeType && ready && filtered.length > 0 && (
          <aside className="gym-tip" aria-label="Sugestões para ginásios">
            <Trophy size={18} aria-hidden="true" />
            <p>
              <strong>Sugestão para ginásios:</strong>{' '}
              {gymTargets?.length
                ? `Ataques do tipo ${translatePokemonType(activeType)} têm vantagem contra ${gymTargets.join(', ')}.`
                : `A PokéAPI não indica vantagem ofensiva direta para o tipo ${translatePokemonType(activeType)}.`}
              <span>
                {' '}
                No filtro atual:{' '}
                {filtered
                  .slice(0, 3)
                  .map(({ name }) => name)
                  .join(', ')}
                .
              </span>
            </p>
          </aside>
        )}
        <div className="catalog-status">
          <div>
            <h2 id="catalog-title" className="sr-only">
              Pokédex
            </h2>
            <p className="result-count" aria-live="polite">
              <span className="pokeball pokeball-small" aria-hidden="true" />
              {loadError
                ? 'Falha ao carregar o catálogo'
                : !ready
                  ? 'Carregando catálogo...'
                  : `${page.total} Pokémon encontrados · ${page.totalPages} ${page.totalPages === 1 ? 'página' : 'páginas'}`}
            </p>
            {ready && pageDetails.isFetching && (
              <p className="update-indicator" role="status">
                Atualizando resultados...
              </p>
            )}
          </div>
          <span className="page-indicator">
            {ready && page.totalPages > 0
              ? `Página ${page.currentPage} de ${page.totalPages}`
              : 'Sem página selecionada'}
          </span>
        </div>

        {loadError || pageError ? (
          <ErrorState
            message={(loadError ?? pageError)?.message ?? 'Falha ao carregar.'}
            onRetry={retry}
          />
        ) : ready && page.total === 0 ? (
          <div className="empty-results">
            <EmptyState>
              Nenhum Pokémon corresponde à busca e aos filtros.
            </EmptyState>
            {activeFilters && (
              <Button
                variant="secondary"
                onClick={() => change({ q: '', type: '', generation: '' })}
              >
                Limpar filtros
              </Button>
            )}
          </div>
        ) : (
          <div className="pokemon-grid" aria-busy={loading}>
            {loading
              ? Array.from(
                  { length: ready ? page.items.length : 8 },
                  (_, index) => <PokemonCardSkeleton key={index} />,
                )
              : pageDetails.data?.map(({ entry, pokemon, error }) =>
                  pokemon ? (
                    <PokemonCard
                      key={entry.id}
                      pokemon={pokemon}
                      selected={selectedId === entry.id}
                      onSelect={() => selectPokemon(entry.id)}
                      favorite={favorites.includes(entry.id)}
                      onToggleFavorite={() => toggleFavorite(entry.id)}
                    />
                  ) : (
                    <div
                      className="pokemon-card card-error"
                      key={entry.id}
                      role="alert"
                    >
                      <p>{error?.message ?? 'Falha ao carregar Pokémon.'}</p>
                      <Button
                        variant="secondary"
                        onClick={() => void pageDetails.refetch()}
                      >
                        Tentar novamente
                      </Button>
                    </div>
                  ),
                )}
          </div>
        )}

        <CatalogPagination
          page={page.currentPage}
          totalPages={page.totalPages}
          disabled={!ready || page.totalPages === 0}
          onChange={(number) => change({ page: number })}
        />
      </section>

      {selectedId !== null && (
        <PokemonDetailArea
          selectedId={selectedId}
          dialogRef={dialogRef}
          onSelectEvolution={setSelectedId}
          onDismiss={closeDetails}
        />
      )}
    </div>
  );
}
