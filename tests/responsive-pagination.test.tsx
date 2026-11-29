import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import {
  pageAfterResize,
  paginateCatalog,
} from '@/features/pokemon/catalog-utils';
import { useResponsivePageSize } from '@/features/pokemon/use-responsive-page-size';
import type { CatalogEntry } from '@/features/pokemon/catalog-data';

const entries: CatalogEntry[] = Array.from({ length: 18 }, (_, index) => ({
  id: index + 1,
  pokemonId: index + 1,
  name: `pokemon-${index + 1}`,
  speciesName: `pokemon-${index + 1}`,
}));

function Harness({
  onResize,
  desktopSize,
}: {
  onResize: (previous: number, next: number) => void;
  desktopSize?: number;
}) {
  const viewport = useResponsivePageSize(onResize, desktopSize);
  return <p>{`${viewport.pageSize}/${viewport.ready}`}</p>;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('paginação de quatro, oito, doze e vinte e quatro mantém ordem e cobre todos os itens', () => {
  for (const size of [4, 8, 12, 24]) {
    const pages = Math.ceil(entries.length / size);
    const ids = Array.from({ length: pages }, (_, index) =>
      paginateCatalog(entries, index + 1, size).items.map(({ id }) => id),
    ).flat();
    expect(ids).toEqual(entries.map(({ id }) => id));
    expect(paginateCatalog(entries, 999, size).currentPage).toBe(pages);
  }
  expect(pageAfterResize(3, 8, 4)).toBe(5);
  expect(pageAfterResize(5, 4, 8)).toBe(3);
  expect(pageAfterResize(2, 4, 24)).toBe(1);
  expect(pageAfterResize(2, 24, 4)).toBe(7);
  expect(pageAfterResize(2, 12, 4)).toBe(4);
  expect(pageAfterResize(4, 4, 12)).toBe(2);
});

test('primeira leitura mobile não remapeia página; redimensionar preserva o primeiro item', () => {
  let matches = true;
  let listener: (() => void) | undefined;
  const media = {
    get matches() {
      return matches;
    },
    addEventListener: vi.fn((_event: string, callback: () => void) => {
      listener = callback;
    }),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => media),
  );
  const onResize = vi.fn();
  expect(renderToString(<Harness onResize={onResize} />)).toContain('8/false');
  render(<Harness onResize={onResize} />);
  expect(screen.getByText('4/true')).toBeInTheDocument();
  expect(onResize).not.toHaveBeenCalled();
  act(() => {
    matches = false;
    listener?.();
  });
  expect(screen.getByText('8/true')).toBeInTheDocument();
  expect(onResize).toHaveBeenCalledWith(4, 8);
  act(() => {
    matches = true;
    listener?.();
  });
  expect(screen.getByText('4/true')).toBeInTheDocument();
  expect(onResize).toHaveBeenLastCalledWith(8, 4);
});

test('limite desktop de favoritos é 24 e mantém quatro no celular', () => {
  let matches = false;
  let listener: (() => void) | undefined;
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      get matches() {
        return matches;
      },
      addEventListener: (_event: string, callback: () => void) => {
        listener = callback;
      },
      removeEventListener: vi.fn(),
    })),
  );
  const onResize = vi.fn();
  expect(
    renderToString(<Harness onResize={onResize} desktopSize={24} />),
  ).toContain('24/false');
  render(<Harness onResize={onResize} desktopSize={24} />);
  expect(screen.getByText('24/true')).toBeInTheDocument();
  act(() => {
    matches = true;
    listener?.();
  });
  expect(screen.getByText('4/true')).toBeInTheDocument();
  expect(onResize).toHaveBeenCalledWith(24, 4);
});
