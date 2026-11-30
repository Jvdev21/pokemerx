import { Search, SlidersHorizontal, Trophy, X } from 'lucide-react';
import type { RefObject } from 'react';
import { Button } from '@/components/ui/button';
import {
  MAX_CATALOG_TYPES,
  toggleCatalogType,
} from '@/features/pokemon/catalog-type-filters';
import {
  EMPTY_CATALOG_FILTERS,
  type CatalogParams,
} from '@/features/pokemon/catalog-utils';
import { translatePokemonType } from '@/features/pokemon/pokemon-visual';

function generationLabel(name: string) {
  return `Geração ${name.replace('generation-', '').toUpperCase()}`;
}

export function CatalogFilterControls({
  q,
  activeFilters,
  activeGeneration,
  selectedTypes,
  typeOptions,
  generationOptions,
  typesPending,
  generationsReady,
  inputRef,
  onSearchInput,
  change,
}: {
  activeFilters: boolean;
  q: string;
  activeGeneration: string;
  selectedTypes: string[];
  typeOptions: readonly { name: string }[];
  generationOptions: readonly { name: string }[];
  typesPending: boolean;
  generationsReady: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onSearchInput: () => void;
  change: (patch: Partial<CatalogParams>) => void;
}) {
  return (
    <>
      <div className="catalog-toolbar" id="catalog-filters">
        <div className="search-field">
          <Search size={20} aria-hidden="true" />
          <label className="sr-only" htmlFor="pokemon-search">
            Buscar por nome ou número
          </label>
          <input
            ref={inputRef}
            id="pokemon-search"
            type="search"
            maxLength={80}
            defaultValue={q}
            onInput={onSearchInput}
            placeholder="Buscar por nome ou número..."
          />
        </div>
        <details
          className="filter-field type-picker"
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || !event.currentTarget.open) return;
            event.preventDefault();
            event.currentTarget.open = false;
            event.currentTarget.querySelector('summary')?.focus();
          }}
        >
          <summary>
            <SlidersHorizontal size={19} aria-hidden="true" />
            {selectedTypes.length
              ? `Tipos (${selectedTypes.length})`
              : 'Tipo: Todos'}
          </summary>
          <fieldset>
            <legend>Filtrar por tipo · até {MAX_CATALOG_TYPES}</legend>
            {typesPending && <p role="status">Carregando tipos...</p>}
            {[...typeOptions]
              .sort((a, b) =>
                translatePokemonType(a.name).localeCompare(
                  translatePokemonType(b.name),
                  'pt-BR',
                ),
              )
              .map(({ name }) => {
                const checked = selectedTypes.includes(name);
                return (
                  <label key={name}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={
                        !checked && selectedTypes.length >= MAX_CATALOG_TYPES
                      }
                      onChange={() =>
                        change({
                          type: toggleCatalogType(selectedTypes, name),
                        })
                      }
                    />
                    {translatePokemonType(name)}
                  </label>
                );
              })}
          </fieldset>
        </details>
        <div className="filter-field">
          <Trophy size={19} aria-hidden="true" />
          <label className="sr-only" htmlFor="generation-filter">
            Filtrar por geração
          </label>
          <select
            id="generation-filter"
            value={activeGeneration}
            disabled={!generationsReady}
            onChange={(event) => change({ generation: event.target.value })}
          >
            <option value="">Geração: Todas</option>
            {generationOptions.map(({ name }) => (
              <option key={name} value={name}>
                {generationLabel(name)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {activeFilters && (
        <div className="active-filters" aria-label="Filtros ativos">
          {q && (
            <button type="button" onClick={() => change({ q: '' })}>
              Busca: {q} <X size={14} aria-hidden="true" />
            </button>
          )}
          {selectedTypes.map((type) => (
            <button
              key={type}
              type="button"
              aria-label={`Remover filtro ${translatePokemonType(type)}`}
              onClick={() =>
                change({
                  type: toggleCatalogType(selectedTypes, type),
                })
              }
            >
              {translatePokemonType(type)} <X size={14} aria-hidden="true" />
            </button>
          ))}
          {activeGeneration && (
            <button type="button" onClick={() => change({ generation: '' })}>
              {generationLabel(activeGeneration)}{' '}
              <X size={14} aria-hidden="true" />
            </button>
          )}
          <Button
            variant="secondary"
            className="clear-filters"
            onClick={() => change(EMPTY_CATALOG_FILTERS)}
          >
            Limpar filtros
          </Button>
        </div>
      )}
    </>
  );
}
