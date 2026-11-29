'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { PokeApiError } from '@/services/poke-api';

export const API_STALE_TIME = 24 * 60 * 60 * 1000;
export const API_GC_TIME = 60 * 60 * 1000;

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: API_STALE_TIME,
            gcTime: API_GC_TIME,
            refetchOnWindowFocus: false,
            retry: (failureCount, error) =>
              failureCount < 2 &&
              error.name !== 'AbortError' &&
              !(
                error instanceof PokeApiError &&
                error.status !== undefined &&
                error.status < 500
              ),
          },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
