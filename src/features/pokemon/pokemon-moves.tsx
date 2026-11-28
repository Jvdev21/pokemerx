'use client';

import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import {
  availableMoveVersions,
  describeLearnMethod,
  movesForVersion,
} from '@/features/pokemon/move-utils';
import { TypeBadge } from '@/features/pokemon/type-badge';
import { pokeApi } from '@/services/poke-api';
import { queryKeys } from '@/services/query-keys';
import type { Pokemon } from '@/types/pokemon';

const MOVES_PER_PAGE = 8;
const categories: Record<string, string> = {
  physical: 'Físico',
  special: 'Especial',
  status: 'Status',
};

export function PokemonMoves({ pokemon }: { pokemon: Pokemon }) {
  const moves = pokemon.moves ?? [];
  const versions = availableMoveVersions(moves);
  const [version, setVersion] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const activeVersion =
    version && versions.some(({ name }) => name === version)
      ? version
      : (versions[0]?.name ?? '');
  const filtered = movesForVersion(moves, activeVersion);
  const totalPages = Math.ceil(filtered.length / MOVES_PER_PAGE);
  const currentPage = Math.min(page, Math.max(1, totalPages));
  const visible = filtered.slice(
    (currentPage - 1) * MOVES_PER_PAGE,
    currentPage * MOVES_PER_PAGE,
  );
  const details = useQueries({
    queries: visible.map(({ move }) => ({
      queryKey: queryKeys.move(move.url),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        pokeApi.moveFromUrl(move.url, signal),
    })),
  });

  if (versions.length === 0) {
    return <p>A PokéAPI não informou ataques para este Pokémon.</p>;
  }

  return (
    <div className="moves-panel">
      <label className="moves-version">
        Versão dos jogos
        <select
          value={activeVersion}
          onChange={(event) => {
            setVersion(event.target.value);
            setPage(1);
          }}
        >
          {versions.map(({ name }) => (
            <option key={name} value={name}>
              {name.replaceAll('-', ' ')}
            </option>
          ))}
        </select>
      </label>
      <p className="moves-count">
        {filtered.length} {filtered.length === 1 ? 'ataque' : 'ataques'} nesta
        versão
      </p>
      <small>
        Método e nível seguem a versão escolhida; os demais valores são os dados
        atuais da PokéAPI.
      </small>
      <ul className="moves-list">
        {visible.map(({ move, conditions }, index) => {
          const query = details[index];
          const data = query?.data;
          return (
            <li
              key={move.url}
              className="move-entry"
              aria-busy={query?.isPending}
            >
              <div className="move-heading">
                <strong>{move.name.replaceAll('-', ' ')}</strong>
                {data && <TypeBadge type={data.type.name} />}
              </div>
              {query?.isPending && <p>Carregando informações...</p>}
              {query?.isError && (
                <div role="alert">
                  <p>{query.error.message}</p>
                  <button type="button" onClick={() => void query.refetch()}>
                    Tentar novamente
                  </button>
                </div>
              )}
              {data && (
                <>
                  <dl className="move-facts">
                    <div>
                      <dt>Poder</dt>
                      <dd>{data.power ?? '—'}</dd>
                    </div>
                    <div>
                      <dt>Precisão</dt>
                      <dd>
                        {data.accuracy === null ? '—' : `${data.accuracy}%`}
                      </dd>
                    </div>
                    <div>
                      <dt>PP</dt>
                      <dd>{data.pp ?? '—'}</dd>
                    </div>
                    <div>
                      <dt>Categoria</dt>
                      <dd>
                        {categories[data.damage_class.name] ??
                          data.damage_class.name}
                      </dd>
                    </div>
                  </dl>
                  <p className="move-method">
                    <strong>Aprendizado:</strong>{' '}
                    {[...new Set(conditions.map(describeLearnMethod))].join(
                      ', ',
                    )}
                  </p>
                </>
              )}
            </li>
          );
        })}
      </ul>
      {totalPages > 1 && (
        <nav className="moves-pagination" aria-label="Páginas de ataques">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Anterior
          </button>
          <span>
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            Próxima
          </button>
        </nav>
      )}
    </div>
  );
}
