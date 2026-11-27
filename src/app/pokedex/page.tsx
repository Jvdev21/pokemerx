import { Suspense } from 'react';
import { PokemonCardSkeleton } from '@/features/pokemon/pokemon-card';
import { PokemonCatalog } from '@/features/pokemon/pokemon-catalog';

export default function PokedexPage() {
  return (
    <Suspense
      fallback={
        <div
          className="catalog-panel"
          role="status"
          aria-label="Carregando catálogo"
        >
          <div className="pokemon-grid" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => (
              <PokemonCardSkeleton key={index} />
            ))}
          </div>
        </div>
      }
    >
      <PokemonCatalog />
    </Suspense>
  );
}
