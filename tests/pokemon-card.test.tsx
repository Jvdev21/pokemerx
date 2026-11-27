import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { PokemonCard } from '@/features/pokemon/pokemon-card';
import {
  formatPokemonNumber,
  translatePokemonType,
} from '@/features/pokemon/pokemon-visual';
import type { Pokemon } from '@/types/pokemon';

const pokemon: Pokemon = {
  id: 1,
  name: 'bulbasaur',
  is_default: true,
  species: {
    name: 'bulbasaur',
    url: 'https://pokeapi.co/api/v2/pokemon-species/1/',
  },
  types: [
    { slot: 1, type: { name: 'grass', url: '' } },
    { slot: 2, type: { name: 'poison', url: '' } },
  ],
  height: 7,
  weight: 69,
  abilities: [],
  stats: [],
  sprites: { front_default: null },
};

test('formata número e traduz tipos conhecidos', () => {
  expect(formatPokemonNumber(1)).toBe('#001');
  expect(translatePokemonType('grass')).toBe('Planta');
  expect(translatePokemonType('poison')).toBe('Venenoso');
});

test('card apresenta dados reais recebidos e permite seleção sem ativar favorito', () => {
  const onSelect = vi.fn();
  const onToggleFavorite = vi.fn();
  render(
    <PokemonCard
      pokemon={pokemon}
      selected={false}
      onSelect={onSelect}
      favorite={false}
      onToggleFavorite={onToggleFavorite}
    />,
  );

  expect(screen.getByText('bulbasaur')).toBeInTheDocument();
  expect(screen.getByText('#001')).toBeInTheDocument();
  expect(screen.getByText('Planta')).toBeInTheDocument();
  expect(screen.getByText('Venenoso')).toBeInTheDocument();
  expect(
    screen.getByRole('img', { name: 'Imagem indisponível de bulbasaur' }),
  ).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', { name: /Adicionar bulbasaur aos favoritos/ }),
  );
  expect(onToggleFavorite).toHaveBeenCalledOnce();
  expect(onSelect).not.toHaveBeenCalled();

  fireEvent.click(
    screen.getByRole('button', { name: /Ver detalhes de bulbasaur/ }),
  );
  expect(onSelect).toHaveBeenCalledOnce();
});
