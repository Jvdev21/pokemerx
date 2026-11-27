'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { loadCatalogPage } from '@/features/pokemon/catalog-data';
import { PokemonDetails } from '@/features/pokemon/pokemon-details';
import type { Pokemon } from '@/types/pokemon';

export function PokemonDetailArea({
  selectedId,
  fallbackPokemon,
  dialogRef,
  onSelectEvolution,
}: {
  selectedId: number | null;
  fallbackPokemon?: Pokemon;
  dialogRef: RefObject<HTMLDialogElement | null>;
  onSelectEvolution: (id: number) => void;
}) {
  const client = useQueryClient();
  const selected = useQuery({
    queryKey: ['pokemon', 'selected-species', selectedId],
    queryFn: async ({ signal }) => {
      const [item] = await loadCatalogPage(
        [
          {
            id: selectedId!,
            pokemonId: selectedId!,
            name: '',
            speciesName: '',
          },
        ],
        client,
        signal,
      );
      if (item?.error) throw item.error;
      if (!item?.pokemon) throw new Error('Pokémon indisponível.');
      return item.pokemon;
    },
    enabled: selectedId !== null,
  });
  const pokemon = selectedId === null ? fallbackPokemon : selected.data;
  const content = (headingId: string, onClose?: () => void) =>
    pokemon ? (
      <PokemonDetails
        key={pokemon.id}
        pokemon={pokemon}
        headingId={headingId}
        onClose={onClose}
        onSelectEvolution={onSelectEvolution}
      />
    ) : selected.isError ? (
      <div className="detail-wait" role="alert">
        <p>{selected.error.message}</p>
        <Button variant="secondary" onClick={() => void selected.refetch()}>
          Tentar novamente
        </Button>
      </div>
    ) : (
      <div className="detail-wait" aria-busy={selectedId !== null}>
        {selectedId === null
          ? 'Selecione um Pokémon para ver seus detalhes.'
          : 'Carregando ficha...'}
      </div>
    );

  return (
    <>
      <aside
        className="details-panel"
        aria-label="Detalhes do Pokémon selecionado"
      >
        {content('desktop-pokemon-title')}
      </aside>
      <dialog
        className="details-dialog"
        ref={dialogRef}
        aria-label="Detalhes do Pokémon selecionado"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
      >
        {!pokemon && (
          <button
            type="button"
            className="detail-close"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar detalhes"
          >
            ×
          </button>
        )}
        {pokemon ? (
          <PokemonDetails
            key={pokemon.id}
            pokemon={pokemon}
            headingId="mobile-pokemon-title"
            onClose={() => dialogRef.current?.close()}
            onSelectEvolution={onSelectEvolution}
          />
        ) : (
          content('mobile-pokemon-title')
        )}
      </dialog>
    </>
  );
}
