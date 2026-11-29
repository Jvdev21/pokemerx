'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { Pokemon } from '@/types/pokemon';

export function PokemonSprite({
  pokemon,
  large = false,
  animated = false,
  back = false,
}: {
  pokemon: Pokemon;
  large?: boolean;
  animated?: boolean;
  back?: boolean;
}) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const sources = [
    ...(back
      ? [
          ...(animated
            ? [
                {
                  url: pokemon.sprites.other?.showdown?.back_default,
                  pixelated: true,
                },
                {
                  url: pokemon.sprites.versions?.['generation-v']?.[
                    'black-white'
                  ]?.animated?.back_default,
                  pixelated: true,
                },
              ]
            : []),
          { url: pokemon.sprites.back_default, pixelated: true },
          {
            url: pokemon.sprites.versions?.['generation-v']?.['black-white']
              ?.back_default,
            pixelated: true,
          },
        ]
      : []),
    ...(large && animated
      ? [
          {
            url: pokemon.sprites.other?.showdown?.front_default,
            pixelated: true,
          },
          {
            url: pokemon.sprites.versions?.['generation-v']?.['black-white']
              ?.animated?.front_default,
            pixelated: true,
          },
        ]
      : []),
    { url: pokemon.sprites.front_default, pixelated: true },
    {
      url: pokemon.sprites.versions?.['generation-v']?.['black-white']
        ?.front_default,
      pixelated: true,
    },
    {
      url: pokemon.sprites.other?.['official-artwork']?.front_default,
      pixelated: false,
    },
  ].filter((source): source is { url: string; pixelated: boolean } =>
    Boolean(source.url),
  );
  const source = sources.find(({ url }) => !failedSources.includes(url));

  if (!source) {
    return (
      <span
        className="sprite-placeholder"
        role="img"
        aria-label={`Imagem indisponível de ${pokemon.name}`}
      >
        ?
      </span>
    );
  }

  return (
    <Image
      src={source.url}
      alt={`Sprite de ${pokemon.name}`}
      width={large ? 192 : 128}
      height={large ? 192 : 128}
      unoptimized
      className={source.pixelated ? 'pokemon-sprite' : 'pokemon-artwork'}
      onError={() => setFailedSources((failed) => [...failed, source.url])}
    />
  );
}
