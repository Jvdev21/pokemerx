'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
import {
  normalizeSearch,
  parseCatalogParams,
  serializeCatalogParams,
  updateCatalogParams,
  type CatalogParams,
} from '@/features/pokemon/catalog-utils';

export function useCatalogUrl() {
  const searchParams = useSearchParams();
  const params = parseCatalogParams(
    new URLSearchParams(searchParams.toString()),
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ownSearchesRef = useRef<string[]>([]);

  useEffect(() => {
    const search = searchParams.toString();
    const ownIndex = ownSearchesRef.current.lastIndexOf(search);
    if (ownIndex !== -1) {
      ownSearchesRef.current.splice(0, ownIndex + 1);
      return;
    }
    ownSearchesRef.current = [];
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (inputRef.current) inputRef.current.value = params.q;
  }, [searchParams, params.q]);

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const navigate = useCallback((next: CatalogParams, replace = false) => {
    const query = serializeCatalogParams(next);
    if (window.location.search.slice(1) === query) return;
    ownSearchesRef.current.push(query);
    const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
  }, []);

  const change = useCallback(
    (patch: Partial<CatalogParams>) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (patch.q !== undefined && inputRef.current)
        inputRef.current.value = patch.q;
      const current = parseCatalogParams(
        new URLSearchParams(window.location.search),
      );
      const q =
        patch.q ??
        normalizeSearch(inputRef.current?.value ?? current.q).slice(0, 80);
      navigate(updateCatalogParams(current, { ...patch, q }));
    },
    [navigate],
  );

  const onSearchInput = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const raw = inputRef.current?.value ?? '';
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      const current = parseCatalogParams(
        new URLSearchParams(window.location.search),
      );
      navigate(
        updateCatalogParams(current, { q: normalizeSearch(raw).slice(0, 80) }),
        true,
      );
    }, 300);
  }, [navigate]);

  return {
    params,
    inputRef,
    onSearchInput,
    change,
    replaceCanonical: navigate,
  };
}
