'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import {
  MOBILE_PAGE_SIZE,
  PAGE_SIZE,
  pageAfterResize,
  parseCatalogParams,
  type CatalogParams,
} from '@/features/pokemon/catalog-utils';

const MOBILE_QUERY = '(max-width: 600px)';
const MOBILE = { pageSize: MOBILE_PAGE_SIZE, ready: true };

export function useResponsivePageSize(
  onResize: (previousSize: number, nextSize: number) => void,
  desktopPageSize = PAGE_SIZE,
) {
  const onResizeRef = useRef(onResize);
  const snapshots = useMemo(
    () => ({
      initial: { pageSize: desktopPageSize, ready: false },
      desktop: { pageSize: desktopPageSize, ready: true },
    }),
    [desktopPageSize],
  );

  const getSnapshot = useCallback(
    () =>
      window.matchMedia?.(MOBILE_QUERY).matches ? MOBILE : snapshots.desktop,
    [snapshots],
  );
  const getServerSnapshot = useCallback(() => snapshots.initial, [snapshots]);

  useEffect(() => {
    onResizeRef.current = onResize;
  }, [onResize]);

  const subscribe = useCallback(
    (notify: () => void) => {
      const media = window.matchMedia?.(MOBILE_QUERY);
      if (!media) return () => {};
      let currentSize = media.matches ? MOBILE_PAGE_SIZE : desktopPageSize;
      const handleChange = () => {
        const nextSize = media.matches ? MOBILE_PAGE_SIZE : desktopPageSize;
        if (nextSize === currentSize) return;
        onResizeRef.current(currentSize, nextSize);
        currentSize = nextSize;
        notify();
      };
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    },
    [desktopPageSize],
  );

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useCatalogPageSize(
  replaceCanonical: (next: CatalogParams, replace?: boolean) => void,
) {
  return useResponsivePageSize((previousSize, nextSize) => {
    const current = parseCatalogParams(
      new URLSearchParams(window.location.search),
    );
    replaceCanonical(
      {
        ...current,
        page: pageAfterResize(current.page, previousSize, nextSize),
      },
      true,
    );
  });
}
