'use client';

import { useQuery } from '@tanstack/react-query';
import { Star, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { getResourceId } from '@/features/pokemon/catalog-data';
import { EvolutionTree } from '@/features/pokemon/evolution-tree';
import { PokemonMoves } from '@/features/pokemon/pokemon-moves';
import { PokemonSprite } from '@/features/pokemon/pokemon-sprite';
import { formatPokemonNumber } from '@/features/pokemon/pokemon-visual';
import { TypeBadge } from '@/features/pokemon/type-badge';
import { usePreferences } from '@/features/profile/preferences';
import { pokeApi } from '@/services/poke-api';
import { queryKeys } from '@/services/query-keys';
import type { Pokemon, PokemonSpecies } from '@/types/pokemon';

const statNames: Record<string, string> = {
  hp: 'HP',
  attack: 'Ataque',
  defense: 'Defesa',
  'special-attack': 'Ataque especial',
  'special-defense': 'Defesa especial',
  speed: 'Velocidade',
};

function getDescription(species: PokemonSpecies) {
  const entry =
    species.flavor_text_entries.find(
      ({ language }) => language.name === 'pt',
    ) ??
    species.flavor_text_entries.find(({ language }) => language.name === 'en');
  return entry
    ? {
        text: entry.flavor_text
          .replace(/[\f\n\r]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim(),
        language: entry.language.name,
      }
    : null;
}

export function PokemonDetails({
  pokemon,
  headingId,
  onClose,
  onSelectEvolution,
  favoritesView = false,
}: {
  pokemon: Pokemon;
  headingId: string;
  onClose?: () => void;
  onSelectEvolution: (id: number) => void;
  favoritesView?: boolean;
}) {
  const [tab, setTab] = useState<'overview' | 'stats' | 'evolution' | 'moves'>(
    'overview',
  );
  const { favorites, reducedMotion, toggleFavorite } = usePreferences();
  const favoriteId = getResourceId(pokemon.species.url, 'pokemon-species');
  const favorite = favorites.includes(favoriteId);
  const species = useQuery({
    queryKey: queryKeys.species(pokemon.species.url),
    queryFn: ({ signal }) =>
      pokeApi.speciesFromUrl(pokemon.species.url, signal),
  });
  const description = species.data ? getDescription(species.data) : null;
  const tabs: { key: typeof tab; label: string }[] = [
    { key: 'overview', label: 'Resumo' },
    { key: 'stats', label: 'Atributos' },
    { key: 'evolution', label: 'Evolução' },
  ];
  if (favoritesView) tabs.push({ key: 'moves', label: 'Ataques' });

  return (
    <div
      className={`detail-content${favoritesView ? ' detail-content--favorites' : ''}`}
      data-primary-type={pokemon.types[0]?.type.name ?? 'unknown'}
    >
      {onClose && (
        <button
          type="button"
          className="detail-close"
          onClick={onClose}
          aria-label="Fechar detalhes"
        >
          <X size={20} aria-hidden="true" />
        </button>
      )}
      <div className="detail-intro">
        <span className="pokemon-number">
          {formatPokemonNumber(pokemon.id)}
        </span>
        <h2 id={headingId}>{pokemon.name}</h2>
        <div className="type-row detail-types">
          {pokemon.types.map(({ type }) => (
            <TypeBadge key={type.name} type={type.name} />
          ))}
        </div>
        <button
          type="button"
          className="detail-favorite"
          aria-label={`${favorite ? 'Remover' : 'Adicionar'} ${pokemon.name} ${favorite ? 'dos' : 'aos'} favoritos`}
          aria-pressed={favorite}
          onClick={() => toggleFavorite(favoriteId)}
        >
          <Star
            size={16}
            fill={favorite ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          {favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
        </button>
      </div>
      <div className="detail-art">
        <PokemonSprite
          key={pokemon.id}
          pokemon={pokemon}
          large
          animated={!reducedMotion}
        />
      </div>
      <div className="detail-tabs" role="group" aria-label="Seções da ficha">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'overview' && (
        <section className="detail-section" aria-label="Resumo do Pokémon">
          <div className="detail-measures">
            <span>
              Altura{' '}
              <strong>
                {typeof pokemon.height === 'number'
                  ? `${(pokemon.height / 10).toLocaleString('pt-BR')} m`
                  : '—'}
              </strong>
            </span>
            <span>
              Peso{' '}
              <strong>
                {typeof pokemon.weight === 'number'
                  ? `${(pokemon.weight / 10).toLocaleString('pt-BR')} kg`
                  : '—'}
              </strong>
            </span>
          </div>
          <h3>Sobre este Pokémon</h3>
          {species.isPending && <p aria-busy="true">Carregando descrição...</p>}
          {species.isError && (
            <div role="alert">
              <p>{species.error.message}</p>
              <Button
                variant="secondary"
                onClick={() => void species.refetch()}
              >
                Tentar novamente
              </Button>
            </div>
          )}
          {species.data && (
            <>
              <p>
                {description?.text ?? 'Descrição não disponível na PokéAPI.'}
              </p>
              {description?.language === 'en' && (
                <small>Descrição original em inglês.</small>
              )}
            </>
          )}
          <h3>Habilidades</h3>
          {pokemon.abilities?.length ? (
            <ul className="ability-list">
              {pokemon.abilities.map(({ ability, is_hidden }) => (
                <li key={ability.name}>
                  {ability.name.replaceAll('-', ' ')}
                  {is_hidden ? ' (oculta)' : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p>Habilidades não disponíveis.</p>
          )}
        </section>
      )}
      {tab === 'stats' && (
        <section className="detail-section" aria-label="Atributos do Pokémon">
          <h3>Atributos base</h3>
          {pokemon.stats?.length ? (
            <div className="stats-list">
              {pokemon.stats.map(({ base_stat, stat }) => (
                <div className="stat-row" key={stat.name}>
                  <span>{statNames[stat.name] ?? stat.name}</span>
                  <strong>{base_stat}</strong>
                  <div className="stat-track" aria-hidden="true">
                    <span
                      style={{
                        width: `${Math.min(100, Math.max(0, base_stat / 2.55))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p>Atributos não disponíveis.</p>
          )}
        </section>
      )}
      {tab === 'evolution' && (
        <section className="detail-section" aria-label="Evolução do Pokémon">
          <h3>Cadeia evolutiva</h3>
          {species.isPending && <p aria-busy="true">Carregando espécie...</p>}
          {species.isError && (
            <div role="alert">
              <p>{species.error.message}</p>
              <Button
                variant="secondary"
                onClick={() => void species.refetch()}
              >
                Tentar novamente
              </Button>
            </div>
          )}
          {species.data && (
            <EvolutionTree
              url={species.data.evolution_chain?.url ?? null}
              onSelect={onSelectEvolution}
            />
          )}
        </section>
      )}
      {tab === 'moves' && favoritesView && (
        <section className="detail-section" aria-label="Ataques do Pokémon">
          <PokemonMoves pokemon={pokemon} />
        </section>
      )}
    </div>
  );
}
