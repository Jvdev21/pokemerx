import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useCatalogUrl } from '@/features/pokemon/use-catalog-url';
import { useCatalogPageSize } from '@/features/pokemon/use-responsive-page-size';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

function SearchHarness() {
  const { params, inputRef, onSearchInput } = useCatalogUrl();
  return (
    <input
      aria-label="Buscar"
      ref={inputRef}
      defaultValue={params.q}
      onInput={onSearchInput}
    />
  );
}

function ResponsiveHarness() {
  const { params, replaceCanonical } = useCatalogUrl();
  const { pageSize } = useCatalogPageSize(replaceCanonical);
  return <span>{`${params.page}/${pageSize}`}</span>;
}

afterEach(() => {
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('redimensionamento remapeia página na URL sem perder busca e filtro', () => {
  let mobile = true;
  let listener: (() => void) | undefined;
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      get matches() {
        return mobile;
      },
      addEventListener: (_event: string, callback: () => void) => {
        listener = callback;
      },
      removeEventListener: vi.fn(),
    })),
  );
  window.history.replaceState(null, '', '/pokedex?q=pika&type=electric&page=3');
  const push = vi.spyOn(window.history, 'pushState');
  render(<ResponsiveHarness />);
  expect(screen.getByText('3/4')).toBeInTheDocument();
  expect(window.location.search).toBe('?q=pika&type=electric&page=3');
  act(() => {
    mobile = false;
    listener?.();
  });
  expect(screen.getByText('2/8')).toBeInTheDocument();
  expect(window.location.search).toBe('?q=pika&type=electric&page=2');
  act(() => {
    mobile = true;
    listener?.();
  });
  expect(screen.getByText('3/4')).toBeInTheDocument();
  expect(window.location.search).toBe('?q=pika&type=electric&page=3');
  expect(push).not.toHaveBeenCalled();
});

test('debounce atualiza a URL e navegação externa restaura o campo sem loop', () => {
  vi.useFakeTimers();
  window.history.replaceState(null, '', '/?page=4');
  const push = vi.spyOn(window.history, 'pushState');
  const { rerender } = render(<SearchHarness />);
  const input = screen.getByRole('textbox', { name: 'Buscar' });

  fireEvent.input(input, { target: { value: 'Pika' } });
  expect(input).toHaveValue('Pika');
  act(() => vi.advanceTimersByTime(299));
  expect(window.location.search).toBe('?page=4');
  act(() => vi.advanceTimersByTime(1));
  expect(window.location.search).toBe('?q=Pika');
  rerender(<SearchHarness />);
  expect(push).toHaveBeenCalledTimes(0);

  act(() => window.history.replaceState(null, '', '/?q=bulba&page=2'));
  rerender(<SearchHarness />);
  expect(input).toHaveValue('bulba');
  expect(push).toHaveBeenCalledTimes(0);
});
