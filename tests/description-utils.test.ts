import { expect, test } from 'vitest';
import { getDescription } from '@/features/pokemon/description-utils';
import type { PokemonSpecies } from '@/types/pokemon';

function species(entries: [string, string][]): PokemonSpecies {
  return {
    id: 1,
    name: 'bulbasaur',
    evolution_chain: null,
    varieties: [],
    flavor_text_entries: entries.map(([language, flavor_text]) => ({
      language: { name: language, url: '' },
      flavor_text,
    })),
  };
}

test('prioriza português e normaliza quebras e caracteres de controle', () => {
  expect(
    getDescription(
      species([
        ['en', 'English'],
        ['pt', '  Uma\f semente\n cresce\t aqui.  '],
      ]),
    ),
  ).toEqual({ language: 'pt', text: 'Uma semente cresce aqui.' });
});

test('usa inglês quando português está vazio e retorna nulo se não há descrição', () => {
  expect(
    getDescription(
      species([
        ['pt', '\n\f'],
        ['en', ' A seed\r grows.'],
      ]),
    ),
  ).toEqual({
    language: 'en',
    text: 'A seed grows.',
  });
  expect(getDescription(species([['es', 'Una semilla']]))).toBeNull();
  expect(getDescription(species([]))).toBeNull();
});
