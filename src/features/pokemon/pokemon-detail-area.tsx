'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { Button } from '@/components/ui/button';
import { loadCatalogPage } from '@/features/pokemon/catalog-data';
import {
  PokemonDetails,
  type DetailTab,
} from '@/features/pokemon/pokemon-details';
import { queryKeys } from '@/services/query-keys';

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
  const [tab, setTab] = useState<DetailTab>('overview');
  const pendingEvolutionFocus = useRef<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      opener.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      dialog.showModal();
    }
  }, [dialogRef]);
  function closeDialog() {
    dialogRef.current?.close();
  }
  function dismiss() {
    onDismiss();
    const target = opener.current?.isConnected
      ? opener.current
      : document.querySelector<HTMLElement>(
          '.catalog-panel a, .catalog-panel button',
        );
    target?.focus();
  }
  const focusEvolution = useCallback(
    (id: number, button: HTMLButtonElement) => {
      if (pendingEvolutionFocus.current !== id) return;
      pendingEvolutionFocus.current = null;
      button.focus();
    },
    [],
  );
  const selected = useQuery({
    queryKey: queryKeys.selectedSpecies(selectedId),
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
  const content = () =>
    pokemon ? (
      <PokemonDetails
        key={pokemon.id}
        pokemon={pokemon}
        headingId="selected-pokemon-title"
        onClose={closeDialog}
        onSelectEvolution={(id) => {
          if (id === selectedId) return;
          pendingEvolutionFocus.current = id;
          onSelectEvolution(id);
        }}
        onEvolutionReady={focusEvolution}
        favoritesView={favoritesView}
        tab={tab}
        onTabChange={setTab}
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
    <dialog
      className="details-dialog"
      ref={dialogRef}
      aria-label="Detalhes do Pokémon selecionado"
      onClose={dismiss}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          closeDialog();
        }
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        ) {
          closeDialog();
        }
      }}
    >
      {!pokemon && (
        <button
          type="button"
          className="detail-close"
          onClick={closeDialog}
          aria-label="Fechar detalhes"
        >
          ×
        </button>
      )}
      {content()}
    </dialog>
  );
}
