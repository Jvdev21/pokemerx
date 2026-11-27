import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useCatalogUrl } from '@/features/pokemon/use-catalog-url';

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

afterEach(() => {
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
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
  expect(push).toHaveBeenCalledTimes(1);

  act(() => window.history.replaceState(null, '', '/?q=bulba&page=2'));
  rerender(<SearchHarness />);
  expect(input).toHaveValue('bulba');
  expect(push).toHaveBeenCalledTimes(1);
});
