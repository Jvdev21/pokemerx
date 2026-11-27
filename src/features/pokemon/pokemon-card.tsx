import { Star } from 'lucide-react';
import { PokemonSprite } from '@/features/pokemon/pokemon-sprite';
import { formatPokemonNumber } from '@/features/pokemon/pokemon-visual';
import { TypeBadge } from '@/features/pokemon/type-badge';
import type { Pokemon } from '@/types/pokemon';

export function PokemonCard({
  pokemon,
  selected,
  onSelect,
  favorite,
  onToggleFavorite,
}: {
  pokemon: Pokemon;
  selected: boolean;
  onSelect: () => void;
  favorite: boolean;
  onToggleFavorite: () => void;
}) {
  const primaryType = pokemon.types[0]?.type.name ?? 'unknown';

  return (
    <article
      className="pokemon-card"
      data-primary-type={primaryType}
      data-selected={selected}
    >
      <button
        type="button"
        className="pokemon-card-select"
        onClick={onSelect}
        aria-label={`Ver detalhes de ${pokemon.name}, ${formatPokemonNumber(pokemon.id)}`}
        aria-pressed={selected}
      >
        <span className="pokemon-card-art">
          <PokemonSprite key={pokemon.id} pokemon={pokemon} />
        </span>
        <span className="pokemon-card-content">
          <span className="pokemon-number">
            {formatPokemonNumber(pokemon.id)}
          </span>
          <strong className="pokemon-name">{pokemon.name}</strong>
          <span className="type-row">
            {pokemon.types.map(({ type }) => (
              <TypeBadge key={type.name} type={type.name} />
            ))}
          </span>
        </span>
      </button>
      <button
        type="button"
        className="favorite-control"
        data-favorite={favorite}
        aria-label={`${favorite ? 'Remover' : 'Adicionar'} ${pokemon.name} ${favorite ? 'dos' : 'aos'} favoritos`}
        aria-pressed={favorite}
        onClick={onToggleFavorite}
      >
        <Star
          size={19}
          fill={favorite ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      </button>
    </article>
  );
}

export function PokemonCardSkeleton() {
  return (
    <div className="pokemon-card pokemon-card-skeleton" aria-hidden="true">
      <div className="pokemon-card-art" />
      <div className="pokemon-card-content">
        <span className="skeleton skeleton-line skeleton-line-short" />
        <span className="skeleton skeleton-line" />
        <span className="skeleton skeleton-line skeleton-line-short" />
      </div>
    </div>
  );
}
