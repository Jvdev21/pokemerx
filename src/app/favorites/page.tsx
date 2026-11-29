'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import {
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import {
  pageAfterResize,
  paginateCatalog,
} from '@/features/pokemon/catalog-utils';
import { PokemonDetailArea } from '@/features/pokemon/pokemon-detail-area';
import { PokemonSprite } from '@/features/pokemon/pokemon-sprite';
import { formatPokemonNumber } from '@/features/pokemon/pokemon-visual';
import { useResponsivePageSize } from '@/features/pokemon/use-responsive-page-size';
import { usePreferences } from '@/features/profile/preferences';
import { queryKeys } from '@/services/query-keys';
import type { Pokemon } from '@/types/pokemon';

const FAVORITES_PAGE_SIZE = 24;

function FavoriteSprite({
  pokemon,
  selected,
  onSelect,
}: {
  pokemon: Pokemon;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className="favorite-sprite"
      data-selected={selected}
      aria-pressed={selected}
      aria-label={`Ver detalhes de ${pokemon.name}, ${formatPokemonNumber(pokemon.id)}`}
      onClick={onSelect}
    >
      <PokemonSprite pokemon={pokemon} />
      <span className="favorite-sprite-name" aria-hidden="true">
        {pokemon.name}
      </span>
    </button>
  );
}

export default function FavoritesPage() {
  const client = useQueryClient();
  const { ready, favorites } = usePreferences();
  const [currentPage, setCurrentPage] = useState(1);
  const { pageSize, ready: viewportReady } = useResponsivePageSize(
    (previousSize, nextSize) => {
      setCurrentPage((page) => pageAfterResize(page, previousSize, nextSize));
    },
    FAVORITES_PAGE_SIZE,
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const index = useQuery({
    queryKey: queryKeys.catalogIndex(),
    queryFn: ({ signal }) => loadCatalogIndex(signal),
    enabled: ready && favorites.length > 0,
  });
  const favoriteSet = new Set(favorites);
  const entries = index.data?.filter(({ id }) => favoriteSet.has(id)) ?? [];
  const page = paginateCatalog(entries, currentPage, pageSize);
  const details = useQuery({
    queryKey: queryKeys.catalogPage(
      page.items.map(({ pokemonId }) => pokemonId),
    ),
    queryFn: ({ signal }) => loadCatalogPage(page.items, client, signal),
    enabled: viewportReady && page.items.length > 0,
  });
  function selectPokemon(id: number) {
    setSelectedId(id);
  }

  function closeDetails() {
    if (dialogRef.current?.open) dialogRef.current.close();
    setSelectedId(null);
  }

  return (
    <div className="catalog-layout favorites-layout">
      <section
        className="catalog-panel favorites-panel"
        aria-labelledby="favorites-title"
      >
        <header className="favorites-heading">
          <h1 id="favorites-title">
            <Star size={22} fill="currentColor" aria-hidden="true" />
            Favoritos
          </h1>
          <Link className="text-action" href="/pokedex">
            Explorar Pokédex
          </Link>
        </header>
        <div
          className="favorites-collection"
          aria-busy={
            !ready ||
            (favorites.length > 0 && (index.isPending || details.isPending))
          }
        >
          {!ready ? (
            <div className="favorite-sprite-grid" aria-hidden="true">
              {Array.from({ length: 6 }, (_, index) => (
                <span
                  className="favorite-sprite-skeleton skeleton"
                  key={index}
                />
              ))}
            </div>
          ) : favorites.length === 0 ? (
            <EmptyState>
              Sua coleção está vazia. Use a estrela na Pokédex para salvar
              Pokémon.
            </EmptyState>
          ) : index.isError ? (
            <ErrorState
              message={index.error.message}
              onRetry={() => void index.refetch()}
            />
          ) : index.isSuccess && entries.length === 0 ? (
            <EmptyState>
              Os favoritos salvos não estão disponíveis no catálogo atual.
            </EmptyState>
          ) : index.isPending || details.isPending ? (
            <div className="favorite-sprite-grid" aria-hidden="true">
              {Array.from({ length: page.items.length || 6 }, (_, index) => (
                <span
                  className="favorite-sprite-skeleton skeleton"
                  key={index}
                />
              ))}
            </div>
          ) : details.isError ? (
            <ErrorState
              message={details.error.message}
              onRetry={() => void details.refetch()}
            />
          ) : (
            <div className="favorite-sprite-grid">
              {details.data?.map(({ entry, pokemon, error }) =>
                pokemon ? (
                  <FavoriteSprite
                    key={entry.id}
                    pokemon={pokemon}
                    selected={selectedId === entry.id}
                    onSelect={() => selectPokemon(entry.id)}
                  />
                ) : (
                  <div
                    className="favorite-sprite-error"
                    key={entry.id}
                    role="alert"
                  >
                    <span>
                      {error?.message ?? 'Falha ao carregar Pokémon.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void details.refetch()}
                    >
                      Tentar novamente
                    </button>
                  </div>
                ),
              )}
            </div>
          )}
        </div>
        <div className="favorites-footer">
          <p aria-live="polite">
            Seus Pokémon favoritos ({ready ? favorites.length : '...'})
          </p>
          {ready && page.totalPages > 1 && (
            <nav
              className="favorites-pagination"
              aria-label="Paginação dos favoritos"
            >
              <button
                type="button"
                aria-label="Página anterior de favoritos"
                disabled={page.currentPage === 1}
                onClick={() => setCurrentPage(page.currentPage - 1)}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <span>
                {page.currentPage} / {page.totalPages}
              </span>
              <button
                type="button"
                aria-label="Próxima página de favoritos"
                disabled={page.currentPage === page.totalPages}
                onClick={() => setCurrentPage(page.currentPage + 1)}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      </section>
      {selectedId !== null && (
        <PokemonDetailArea
          selectedId={selectedId}
          dialogRef={dialogRef}
          onSelectEvolution={setSelectedId}
          onDismiss={closeDetails}
          favoritesView
        />
      )}
    </div>
  );
}
