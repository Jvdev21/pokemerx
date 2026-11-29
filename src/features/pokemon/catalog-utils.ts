import type { CatalogEntry } from '@/features/pokemon/catalog-data';

export const PAGE_SIZE = 8;
export const MOBILE_PAGE_SIZE = 4;

export function pageAfterResize(
  page: number,
  previousSize: number,
  nextSize: number,
) {
  return Math.floor(((Math.max(1, page) - 1) * previousSize) / nextSize) + 1;
}

export interface CatalogParams {
  q: string;
  type: string;
  generation: string;
  page: number;
}

export function normalizeSearch(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

export function parseCatalogParams(search: URLSearchParams): CatalogParams {
  const rawPage = search.get('page') ?? '';
  const page = /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const normalizeOption = (value: string | null) => {
    const option = value?.trim().toLowerCase() ?? '';
    return /^[a-z0-9-]{1,40}$/.test(option) ? option : '';
  };

  return {
    q: normalizeSearch(search.get('q') ?? '').slice(0, 80),
    type: normalizeOption(search.get('type')),
    generation: normalizeOption(search.get('generation')),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

export function serializeCatalogParams(params: CatalogParams) {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.type) search.set('type', params.type);
  if (params.generation) search.set('generation', params.generation);
  if (params.page > 1) search.set('page', String(params.page));
  return search.toString();
}

export function updateCatalogParams(
  current: CatalogParams,
  patch: Partial<CatalogParams>,
): CatalogParams {
  const next = { ...current, ...patch };
  if (
    next.q !== current.q ||
    next.type !== current.type ||
    next.generation !== current.generation
  ) {
    next.page = 1;
  }
  return next;
}

export function validateCatalogOptions(
  params: CatalogParams,
  types: ReadonlyArray<{ name: string }>,
  generations: ReadonlyArray<{ name: string }>,
): CatalogParams {
  return {
    ...params,
    type: types.some(({ name }) => name === params.type) ? params.type : '',
    generation: generations.some(({ name }) => name === params.generation)
      ? params.generation
      : '',
  };
}

export function filterCatalog(
  entries: CatalogEntry[],
  q: string,
  typeIds?: Set<number>,
  generationIds?: Set<number>,
) {
  const normalized = normalizeSearch(q).toLowerCase();
  const numeric = normalized.match(/^#?0*(\d+)$/);
  const exactId = numeric ? Number(numeric[1]) : null;
  const text = normalized.replace(/\s+/g, '-');

  return entries
    .filter((entry) => {
      const matchesSearch = numeric
        ? Number.isSafeInteger(exactId) && entry.id === exactId
        : entry.name.toLowerCase().includes(text) ||
          entry.speciesName.toLowerCase().includes(text);
      return (
        matchesSearch &&
        (!typeIds || typeIds.has(entry.pokemonId)) &&
        (!generationIds || generationIds.has(entry.id))
      );
    })
    .sort((a, b) => a.id - b.id);
}

export function paginateCatalog(
  entries: CatalogEntry[],
  page: number,
  pageSize = PAGE_SIZE,
) {
  const totalPages = Math.ceil(entries.length / pageSize);
  const currentPage =
    totalPages === 0 ? 1 : Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    items: entries.slice(start, start + pageSize),
    total: entries.length,
    totalPages,
    currentPage,
  };
}

export function visiblePageNumbers(page: number, totalPages: number) {
  const values = new Set([1, totalPages]);
  for (let offset = -2; offset <= 2; offset++) values.add(page + offset);
  return [...values]
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b);
}
