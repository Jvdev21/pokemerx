'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trophy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import {
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import { CatalogFilterControls } from '@/features/pokemon/catalog-filter-controls';
import { CatalogPagination } from '@/features/pokemon/catalog-pagination';
import {
  filterCatalog,
  EMPTY_CATALOG_FILTERS,
  paginateCatalog,
} from '@/features/pokemon/catalog-utils';
import {
  PokemonCard,
  PokemonCardSkeleton,
} from '@/features/pokemon/pokemon-card';
import { PokemonDetailArea } from '@/features/pokemon/pokemon-detail-area';
import { translatePokemonType } from '@/features/pokemon/pokemon-visual';
import { useCatalogFilters } from '@/features/pokemon/use-catalog-filters';
import { useCatalogUrl } from '@/features/pokemon/use-catalog-url';
import { useCatalogPageSize } from '@/features/pokemon/use-responsive-page-size';
import { usePreferences } from '@/features/profile/preferences';
import { queryKeys } from '@/services/query-keys';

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
  const filters = useCatalogFilters(params);
  const {
    activeType,
    selectedTypes,
    activeGeneration,
    typeIds,
    generationIds,
    gymTargets,
  } = filters;
  const [firstType] = selectedTypes;
  const loadError = catalog.error ?? filters.error;
  const ready = catalog.isSuccess && filters.ready;
  const filtered = ready
    ? filterCatalog(catalog.data, params.q, typeIds, generationIds)
    : [];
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
    filters.retry();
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
        <CatalogFilterControls
          q={params.q}
          activeFilters={activeFilters}
          selectedTypes={selectedTypes}
          activeGeneration={activeGeneration}
          typeOptions={filters.typeOptions}
          generationOptions={filters.generationOptions}
          typesPending={filters.typesPending}
          generationsReady={filters.generationsReady}
          inputRef={inputRef}
          onSearchInput={onSearchInput}
          change={change}
        />
        {firstType && ready && filtered.length > 0 && (
          <aside className="gym-tip" aria-label="Sugestões para ginásios">
            <Trophy size={18} aria-hidden="true" />
            <p>
              <strong>Sugestão para ginásios:</strong>{' '}
              {gymTargets?.length
                ? `Ataques do tipo ${translatePokemonType(firstType)} têm vantagem contra ${gymTargets.join(', ')}.`
                : `A PokéAPI não indica vantagem ofensiva direta para o tipo ${translatePokemonType(firstType)}.`}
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
                onClick={() => change(EMPTY_CATALOG_FILTERS)}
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
