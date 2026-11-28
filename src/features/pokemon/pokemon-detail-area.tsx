'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, type RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { loadCatalogPage } from '@/features/pokemon/catalog-data';
import { PokemonDetails } from '@/features/pokemon/pokemon-details';

export function PokemonDetailArea({
  selectedId,
  dialogRef,
  onSelectEvolution,
  onDismiss,
  favoritesView = false,
}: {
  selectedId: number;
  dialogRef: RefObject<HTMLDialogElement | null>;
  onSelectEvolution: (id: number) => void;
  onDismiss: () => void;
  favoritesView?: boolean;
}) {
  const client = useQueryClient();
  const responsiveClose = useRef(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    const media = window.matchMedia?.('(max-width: 1100px)');
    if (!dialog || !media) return;
    const syncDialog = () => {
      if (media.matches && !dialog.open) dialog.showModal();
      if (!media.matches && dialog.open) {
        responsiveClose.current = true;
        dialog.close();
      }
    };
    syncDialog();
    media.addEventListener?.('change', syncDialog);
    return () => media.removeEventListener?.('change', syncDialog);
  }, [dialogRef, selectedId]);
  const selected = useQuery({
    queryKey: ['pokemon', 'selected-species', selectedId],
    queryFn: async ({ signal }) => {
      const [item] = await loadCatalogPage(
        [
          {
            id: selectedId,
            pokemonId: selectedId,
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
  });
  const pokemon = selected.data;
  const content = (headingId: string) =>
    pokemon ? (
      <PokemonDetails
        key={pokemon.id}
        pokemon={pokemon}
        headingId={headingId}
        onClose={onDismiss}
        onSelectEvolution={onSelectEvolution}
        favoritesView={favoritesView}
      />
    ) : selected.isError ? (
      <div className="detail-wait" role="alert">
        <p>{selected.error.message}</p>
        <Button variant="secondary" onClick={() => void selected.refetch()}>
          Tentar novamente
        </Button>
      </div>
    ) : (
      <div className="detail-wait" aria-busy="true">
        Carregando ficha...
      </div>
    );

  return (
    <>
      <aside
        className="details-panel"
        aria-label="Detalhes do Pokémon selecionado"
      >
        {!pokemon && (
          <button
            type="button"
            className="detail-close"
            onClick={onDismiss}
            aria-label="Fechar detalhes"
          >
            ×
          </button>
        )}
        {content('desktop-pokemon-title')}
      </aside>
      <dialog
        className="details-dialog"
        ref={dialogRef}
        aria-label="Detalhes do Pokémon selecionado"
        onClose={() => {
          if (responsiveClose.current) {
            responsiveClose.current = false;
            return;
          }
          onDismiss();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
      >
        {!pokemon && (
          <button
            type="button"
            className="detail-close"
            onClick={onDismiss}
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
            onClose={onDismiss}
            onSelectEvolution={onSelectEvolution}
            favoritesView={favoritesView}
          />
        ) : (
          content('mobile-pokemon-title')
        )}
      </dialog>
    </>
  );
}
