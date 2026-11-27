'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import {
  loadCatalogIndex,
  loadCatalogPage,
} from '@/features/pokemon/catalog-data';
import { CatalogPagination } from '@/features/pokemon/catalog-pagination';
import { paginateCatalog } from '@/features/pokemon/catalog-utils';
import {
  PokemonCard,
  PokemonCardSkeleton,
} from '@/features/pokemon/pokemon-card';
import { PokemonDetailArea } from '@/features/pokemon/pokemon-detail-area';
import { usePreferences } from '@/features/profile/preferences';
import { queryKeys } from '@/services/query-keys';

export default function FavoritesPage() {
  const client = useQueryClient();
  const { ready, favorites, toggleFavorite } = usePreferences();
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const index = useQuery({
    queryKey: queryKeys.catalogIndex(),
    queryFn: ({ signal }) => loadCatalogIndex(signal),
    enabled: ready && favorites.length > 0,
  });
  const favoriteSet = new Set(favorites);
  const entries = index.data?.filter(({ id }) => favoriteSet.has(id)) ?? [];
  const page = paginateCatalog(entries, currentPage);
  const details = useQuery({
    queryKey: queryKeys.catalogPage(
      page.items.map(({ pokemonId }) => pokemonId),
    ),
    queryFn: ({ signal }) => loadCatalogPage(page.items, client, signal),
    enabled: page.items.length > 0,
  });
  const fallbackPokemon = details.data?.find(({ pokemon }) => pokemon)?.pokemon;

  function selectPokemon(id: number) {
    setSelectedId(id);
    if (window.matchMedia('(max-width: 1100px)').matches)
      dialogRef.current?.showModal();
  }

  return (
    <div className="catalog-layout">
      <section
        className="catalog-panel favorites-panel"
        aria-labelledby="favorites-title"
      >
        <div className="catalog-status">
          <div>
            <p className="section-eyebrow">Sua coleção</p>
            <h1 id="favorites-title">Favoritos</h1>
            <p className="result-count" aria-live="polite">
              {ready
                ? `${favorites.length} Pokémon favoritos`
                : 'Carregando favoritos...'}
            </p>
          </div>
          <Link className="text-action" href="/pokedex">
            Explorar Pokédex
          </Link>
        </div>
        {!ready ? (
          <div className="pokemon-grid" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => (
              <PokemonCardSkeleton key={index} />
            ))}
          </div>
        ) : favorites.length === 0 ? (
          <EmptyState>
            Nenhum Pokémon favorito ainda. Use a estrela nos cards para salvar.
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
          <div className="pokemon-grid" aria-busy="true">
            {Array.from({ length: page.items.length || 4 }, (_, index) => (
              <PokemonCardSkeleton key={index} />
            ))}
          </div>
        ) : details.isError ? (
          <ErrorState
            message={details.error.message}
            onRetry={() => void details.refetch()}
          />
        ) : (
          <div className="pokemon-grid">
            {details.data?.map(({ entry, pokemon, error }) =>
              pokemon ? (
                <PokemonCard
                  key={entry.id}
                  pokemon={pokemon}
                  selected={
                    selectedId === null
                      ? fallbackPokemon?.id === pokemon.id
                      : selectedId === entry.id
                  }
                  onSelect={() => selectPokemon(entry.id)}
                  favorite
                  onToggleFavorite={() => toggleFavorite(entry.id)}
                />
              ) : (
                <div
                  className="pokemon-card card-error"
                  key={entry.id}
                  role="alert"
                >
                  <p>{error?.message ?? 'Falha ao carregar Pokémon.'}</p>
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => void details.refetch()}
                  >
                    Tentar novamente
                  </button>
                </div>
              ),
            )}
          </div>
        )}
        <CatalogPagination
          page={page.currentPage}
          totalPages={page.totalPages}
          disabled={!ready || page.totalPages === 0}
          onChange={setCurrentPage}
        />
      </section>
      <PokemonDetailArea
        selectedId={selectedId}
        fallbackPokemon={fallbackPokemon}
        dialogRef={dialogRef}
        onSelectEvolution={setSelectedId}
      />
    </div>
  );
}
