'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { loadCatalogPage } from '@/features/pokemon/catalog-data';
import {
  evolutionIds,
  mapEvolutionChain,
  type EvolutionStage,
} from '@/features/pokemon/evolution-utils';
import { PokemonSprite } from '@/features/pokemon/pokemon-sprite';
import { formatPokemonNumber } from '@/features/pokemon/pokemon-visual';
import { usePreferences } from '@/features/profile/preferences';
import { pokeApi } from '@/services/poke-api';
import { queryKeys } from '@/services/query-keys';
import type { Pokemon } from '@/types/pokemon';

function Stage({
  stage,
  pokemonBySpecies,
  onSelect,
  selectedId,
  onSelectedReady,
}: {
  stage: EvolutionStage;
  pokemonBySpecies: Map<number, Pokemon>;
  onSelect: (id: number) => void;
  selectedId: number;
  onSelectedReady: (id: number, button: HTMLButtonElement) => void;
}) {
  const pokemon = pokemonBySpecies.get(stage.id);
  const { favorites } = usePreferences();
  return (
    <li>
      <div className="evolution-branch">
        {stage.conditions.length > 0 && (
          <div
            className="evolution-conditions"
            aria-label="Condições de evolução"
          >
            {stage.conditions.map((condition, index) => (
              <span key={`${condition}-${index}`}>
                {index > 0 && <strong> ou </strong>}
                {condition}
              </span>
            ))}
          </div>
        )}
        <button
          type="button"
          className="evolution-stage"
          aria-current={stage.id === selectedId ? 'true' : undefined}
          ref={(button) => {
            if (button && stage.id === selectedId)
              onSelectedReady(stage.id, button);
          }}
          onClick={() => onSelect(stage.id)}
        >
          <span className="evolution-sprite">
            {pokemon ? (
              <PokemonSprite key={pokemon.id} pokemon={pokemon} />
            ) : (
              <span className="sprite-placeholder" aria-hidden="true">
                ?
              </span>
            )}
          </span>
          <span>
            {formatPokemonNumber(stage.id)}{' '}
            <strong>{pokemon?.name ?? stage.name}</strong>
          </span>
          {favorites.includes(stage.id) && (
            <Star
              className="evolution-favorite"
              size={14}
              fill="currentColor"
              aria-label="Favorito"
            />
          )}
        </button>
      </div>
      {stage.children.length > 0 && (
        <ul>
          {stage.children.map((child) => (
            <Stage
              key={child.id}
              stage={child}
              pokemonBySpecies={pokemonBySpecies}
              onSelect={onSelect}
              selectedId={selectedId}
              onSelectedReady={onSelectedReady}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function EvolutionTree({
  url,
  onSelect,
  selectedId,
  onSelectedReady,
}: {
  url: string | null;
  onSelect: (id: number) => void;
  selectedId: number;
  onSelectedReady: (id: number, button: HTMLButtonElement) => void;
}) {
  const client = useQueryClient();
  const chain = useQuery({
    queryKey: queryKeys.evolutionChainUrl(url ?? ''),
    queryFn: async ({ signal }) =>
      mapEvolutionChain(
        (await pokeApi.evolutionChainFromUrl(url ?? '', signal)).chain,
      ),
    enabled: Boolean(url),
  });
  const root = chain.data ?? null;
  const ids = root ? evolutionIds(root) : [];
  const stages = useQuery({
    queryKey: queryKeys.catalogPage(ids),
    queryFn: ({ signal }) =>
      loadCatalogPage(
        ids.map((id) => ({ id, pokemonId: id, name: '', speciesName: '' })),
        client,
        signal,
      ),
    enabled: ids.length > 0,
  });
  const pokemonBySpecies = new Map(
    stages.data?.flatMap(({ entry, pokemon }) =>
      pokemon ? [[entry.id, pokemon] as const] : [],
    ) ?? [],
  );

  if (!url) return <p>Cadeia evolutiva não informada na PokéAPI.</p>;
  if (chain.isPending) return <p aria-busy="true">Carregando evoluções...</p>;
  if (chain.isError)
    return (
      <div role="alert">
        <p>{chain.error.message}</p>
        <Button variant="secondary" onClick={() => void chain.refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  if (!root) return <p>Cadeia evolutiva indisponível.</p>;

  return (
    <div className="evolution-tree">
      {root.children.length === 0 && (
        <p>Este Pokémon não possui evolução conhecida.</p>
      )}
      {stages.isPending && (
        <p aria-busy="true">Carregando sprites da cadeia...</p>
      )}
      {stages.isError && (
        <div role="alert">
          <p>{stages.error.message}</p>
          <Button variant="secondary" onClick={() => void stages.refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}
      {stages.data?.some(({ error }) => error) && (
        <Button variant="secondary" onClick={() => void stages.refetch()}>
          Tentar carregar sprites novamente
        </Button>
      )}
      <ul>
        <Stage
          stage={root}
          pokemonBySpecies={pokemonBySpecies}
          onSelect={onSelect}
          selectedId={selectedId}
          onSelectedReady={onSelectedReady}
        />
      </ul>
    </div>
  );
}
