import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { PokemonSprite } from '@/features/pokemon/pokemon-sprite';
import type { Pokemon } from '@/types/pokemon';

const pokemon = {
  id: 1,
  name: 'bulbasaur',
  sprites: {
    front_default:
      'https://raw.githubusercontent.com/PokeAPI/sprites/static.png',
    other: {
      showdown: {
        front_default:
          'https://raw.githubusercontent.com/PokeAPI/sprites/showdown.gif',
      },
    },
    versions: {
      'generation-v': {
        'black-white': {
          animated: {
            front_default:
              'https://raw.githubusercontent.com/PokeAPI/sprites/animated.gif',
          },
          front_default: null,
        },
      },
    },
  },
} as Pokemon;

afterEach(cleanup);

test('usa animação apenas no destaque e volta ao sprite estático quando desativada', () => {
  const view = render(<PokemonSprite pokemon={pokemon} large animated />);
  const image = screen.getByRole('img', { name: 'Sprite de bulbasaur' });
  expect(image).toHaveAttribute('src', expect.stringContaining('animated.gif'));

  view.rerender(<PokemonSprite pokemon={pokemon} large animated={false} />);
  expect(image).toHaveAttribute('src', expect.stringContaining('static.png'));
  view.rerender(<PokemonSprite pokemon={pokemon} />);
  expect(image).toHaveAttribute('src', expect.stringContaining('static.png'));
});

test('tenta outra URL retornada pela API se o primeiro GIF falhar', () => {
  render(<PokemonSprite pokemon={pokemon} large animated />);
  const image = screen.getByRole('img', { name: 'Sprite de bulbasaur' });
  fireEvent.error(image);
  expect(image).toHaveAttribute('src', expect.stringContaining('showdown.gif'));
});

test('prioriza sprite traseiro e usa o frontal quando ele falha', () => {
  render(
    <PokemonSprite
      pokemon={{
        ...pokemon,
        sprites: {
          ...pokemon.sprites,
          back_default:
            'https://raw.githubusercontent.com/PokeAPI/sprites/back.png',
        },
      }}
      back
    />,
  );
  const image = screen.getByRole('img', { name: 'Sprite de bulbasaur' });
  expect(image).toHaveAttribute('src', expect.stringContaining('back.png'));
  fireEvent.error(image);
  expect(image).toHaveAttribute('src', expect.stringContaining('static.png'));
});
