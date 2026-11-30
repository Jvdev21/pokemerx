'use client';

import { useQueries, useQuery } from '@tanstack/react-query';
import {
  getGenerationSpeciesIds,
  getPokemonTypeIds,
} from '@/features/pokemon/catalog-data';
import {
  catalogTypeOptions,
  splitCatalogTypes,
} from '@/features/pokemon/catalog-type-filters';
import {
  validateCatalogOptions,
  type CatalogParams,
} from '@/features/pokemon/catalog-utils';
import { translatePokemonType } from '@/features/pokemon/pokemon-visual';
import { listAllPokeApiResources, pokeApi } from '@/services/poke-api';
import { queryKeys } from '@/services/query-keys';

export function useCatalogFilters(params: CatalogParams) {
  const types = useQuery({
    queryKey: queryKeys.types(),
    queryFn: ({ signal }) => listAllPokeApiResources('type', signal),
  });
  const generations = useQuery({
    queryKey: queryKeys.generations(),
    queryFn: ({ signal }) => listAllPokeApiResources('generation', signal),
  });

  const validated = validateCatalogOptions(
    params,
    types.data ?? [],
    generations.data ?? [],
  );
  const activeType = validated.type;
  const selectedTypes = splitCatalogTypes(activeType);
  const activeGeneration = validated.generation;
  const typeMembers = useQueries({
    queries: selectedTypes.map((type) => ({
      queryKey: queryKeys.type(type),
      queryFn: ({ signal }) => pokeApi.type(type, signal),
    })),
  });
  const generationMembers = useQuery({
    queryKey: queryKeys.generation(activeGeneration),
    queryFn: ({ signal }) => pokeApi.generation(activeGeneration, signal),
    enabled: Boolean(activeGeneration),
  });

  const filterQueries = [
    types,
    generations,
    ...typeMembers,
    ...(activeGeneration ? [generationMembers] : []),
  ];
  const error = filterQueries.find((query) => query.isError)?.error;
  const ready = filterQueries.every((query) => query.isSuccess);
  const typeIds = typeMembers.flatMap(({ data }) =>
    data ? [getPokemonTypeIds(data.pokemon)] : [],
  );
  const generationIds = generationMembers.data
    ? getGenerationSpeciesIds(generationMembers.data.pokemon_species)
    : undefined;
  const gymTargets = typeMembers[0]?.data?.damage_relations.double_damage_to
    .slice(0, 3)
    .map(({ name }) => translatePokemonType(name));

  function retry() {
    for (const query of filterQueries) {
      if (query.isError) void query.refetch();
    }
  }
  return {
    activeType,
    selectedTypes,
    activeGeneration,
    error,
    ready,
    typeIds,
    generationIds,
    gymTargets,
    retry,
    typeOptions: catalogTypeOptions(types.data ?? []),
    generationOptions: generations.data ?? [],
    typesPending: types.isPending,
    generationsReady: generations.isSuccess,
  };
}
