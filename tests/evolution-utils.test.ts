import { expect, test } from 'vitest';
import {
  describeEvolution,
  evolutionIds,
  mapEvolutionChain,
} from '@/features/pokemon/evolution-utils';
import type { EvolutionDetail, EvolutionNode } from '@/types/pokemon';

const node = (
  id: number,
  name: string,
  children: EvolutionNode[] = [],
  evolution_details: EvolutionDetail[] = [],
): EvolutionNode => ({
  species: { name, url: `https://pokeapi.co/api/v2/pokemon-species/${id}/` },
  evolution_details,
  evolves_to: children,
});
const detail = (fields: Partial<EvolutionDetail>) =>
  ({ trigger: { name: 'level-up', url: '' }, ...fields }) as EvolutionDetail;

test('percorre cadeia linear completa e preserva condições', () => {
  const chain = mapEvolutionChain(
    node(1, 'bulbasaur', [
      node(
        2,
        'ivysaur',
        [node(3, 'venusaur', [], [detail({ min_level: 32 })])],
        [detail({ min_level: 16 })],
      ),
    ]),
  );
  expect(evolutionIds(chain)).toEqual([1, 2, 3]);
  expect(chain.children[0]?.conditions).toEqual(['Nível 16']);
  expect(chain.children[0]?.children[0]?.conditions).toEqual(['Nível 32']);
});

test('preserva ramificações e alternativas de Eevee', () => {
  const stone = detail({
    trigger: { name: 'use-item', url: '' },
    item: { name: 'water-stone', url: '' },
  });
  const chain = mapEvolutionChain(
    node(133, 'eevee', [
      node(134, 'vaporeon', [], [stone, stone]),
      node(
        135,
        'jolteon',
        [],
        [
          detail({
            trigger: { name: 'use-item', url: '' },
            item: { name: 'thunder-stone', url: '' },
          }),
        ],
      ),
    ]),
  );
  expect(evolutionIds(chain)).toEqual([133, 134, 135]);
  expect(chain.children[0]?.conditions).toEqual(['Usar water stone']);
  expect(chain.children[1]?.conditions).toEqual(['Usar thunder stone']);
});

test('trata Ditto sem evolução e combina múltiplos requisitos', () => {
  expect(mapEvolutionChain(node(132, 'ditto')).children).toEqual([]);
  expect(
    describeEvolution(detail({ min_happiness: 220, time_of_day: 'night' })),
  ).toBe('Felicidade 220+ · Período: night');
});
