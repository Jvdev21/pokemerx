export const MAX_CATALOG_TYPES = 2;

const specialTypes = new Set(['unknown', 'shadow', 'stellar']);

export function catalogTypeOptions<T extends { name: string }>(
  options: readonly T[],
) {
  return [
    ...new Map(
      options
        .filter(({ name }) => !specialTypes.has(name))
        .map((option) => [option.name, option]),
    ).values(),
  ];
}

export function splitCatalogTypes(value: string) {
  return value.split(',').filter(Boolean);
}

export function toggleCatalogType(selected: string[], type: string) {
  if (selected.includes(type))
    return selected.filter((current) => current !== type).join(',');
  return [...selected, type].slice(0, MAX_CATALOG_TYPES).join(',');
}
