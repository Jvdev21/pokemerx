import { describe, expect, test } from 'vitest';
import type { CatalogEntry } from '@/features/pokemon/catalog-data';
import {
  filterCatalog,
  paginateCatalog,
  parseCatalogParams,
  serializeCatalogParams,
  updateCatalogParams,
  validateCatalogOptions,
} from '@/features/pokemon/catalog-utils';

const entries: CatalogEntry[] = [
  { id: 172, pokemonId: 172, name: 'pichu', speciesName: 'pichu' },
  { id: 25, pokemonId: 25, name: 'pikachu', speciesName: 'pikachu' },
  { id: 26, pokemonId: 26, name: 'raichu', speciesName: 'raichu' },
  { id: 386, pokemonId: 386, name: 'deoxys-normal', speciesName: 'deoxys' },
];

describe('busca e filtros globais', () => {
  test('busca parte do nome sem diferenciar maiúsculas e espaços externos', () => {
    expect(filterCatalog(entries, '  PI  ').map(({ id }) => id)).toEqual([
      25, 172,
    ]);
    expect(filterCatalog(entries, 'deoxy').map(({ id }) => id)).toEqual([386]);
  });

  test.each(['25', '025', '#025'])(
    'busca o número %s de forma exata',
    (value) => {
      expect(filterCatalog(entries, value).map(({ id }) => id)).toEqual([25]);
    },
  );

  test('intersecta busca, tipo e geração antes da paginação', () => {
    const electric = new Set([25, 26, 172]);
    const generationOne = new Set([25, 26, 386]);
    expect(
      filterCatalog(entries, 'pi', electric, generationOne).map(({ id }) => id),
    ).toEqual([25]);
    expect(
      filterCatalog(entries, '', electric, generationOne).map(({ id }) => id),
    ).toEqual([25, 26]);
  });

  test('mostra zero resultados sem confundir com página existente', () => {
    const result = paginateCatalog(filterCatalog(entries, 'inexistente'), 3);
    expect(result).toMatchObject({
      total: 0,
      totalPages: 0,
      currentPage: 1,
      items: [],
    });
  });
});

describe('paginação e URL', () => {
  test('pagina depois de filtrar e ajusta a última página', () => {
    const many = Array.from({ length: 53 }, (_, index) => ({
      id: index + 1,
      pokemonId: index + 1,
      name: `pokemon-${index + 1}`,
      speciesName: `pokemon-${index + 1}`,
    }));
    const filtered = filterCatalog(
      many,
      '',
      new Set(many.map(({ id }) => id).filter((id) => id % 2)),
    );
    const page = paginateCatalog(filtered, 99);
    expect(page).toMatchObject({ total: 27, totalPages: 4, currentPage: 4 });
    expect(page.items.map(({ id }) => id)).toEqual([49, 51, 53]);
  });

  test('exibe oito Pokémon por página', () => {
    const many = Array.from({ length: 25 }, (_, index) => ({
      id: index + 1,
      pokemonId: index + 1,
      name: `pokemon-${index + 1}`,
      speciesName: `pokemon-${index + 1}`,
    }));
    expect(paginateCatalog(many, 1).items).toHaveLength(8);
    expect(paginateCatalog(many, 2).items).toHaveLength(8);
    expect(paginateCatalog(many, 3).items).toHaveLength(8);
    expect(paginateCatalog(many, 4).items.map(({ id }) => id)).toEqual([25]);
  });

  test('retorna à primeira página quando busca ou filtro muda', () => {
    const current = { q: '', type: 'fire', generation: '', page: 5 };
    expect(updateCatalogParams(current, { q: 'char' }).page).toBe(1);
    expect(updateCatalogParams(current, { type: 'water' }).page).toBe(1);
    expect(
      updateCatalogParams(current, { generation: 'generation-ii' }).page,
    ).toBe(1);
    expect(updateCatalogParams(current, { page: 3 }).page).toBe(3);
  });

  test('normaliza parâmetros inválidos e remove opções desconhecidas', () => {
    const parsed = parseCatalogParams(
      new URLSearchParams(
        'q=%20%20Pika%20%20Chu%20&type=fire!&generation=unknown&page=0',
      ),
    );
    expect(parsed).toEqual({
      q: 'Pika Chu',
      type: '',
      generation: 'unknown',
      page: 1,
    });
    expect(
      validateCatalogOptions(
        parsed,
        [{ name: 'fire' }],
        [{ name: 'generation-i' }],
      ),
    ).toEqual({ q: 'Pika Chu', type: '', generation: '', page: 1 });
    expect(
      parseCatalogParams(new URLSearchParams('page=999999999999999999999'))
        .page,
    ).toBe(1);
  });

  test('serializa apenas parâmetros ativos para links compartilháveis', () => {
    expect(
      serializeCatalogParams({
        q: '#025',
        type: 'electric',
        generation: 'generation-i',
        page: 2,
      }),
    ).toBe('q=%23025&type=electric&generation=generation-i&page=2');
  });
});
