import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import {
  normalizeTrainerName,
  parseFavorites,
  PreferencesProvider,
  usePreferences,
} from '@/features/profile/preferences';

function Harness() {
  const {
    ready,
    trainerName,
    favorites,
    reducedMotion,
    saveTrainerName,
    toggleFavorite,
  } = usePreferences();
  return (
    <div>
      <span>{ready ? 'pronto' : 'carregando'}</span>
      <span>{trainerName ?? 'sem registro'}</span>
      <span>{favorites.join(',')}</span>
      <span>{reducedMotion ? 'movimento reduzido' : 'movimento padrão'}</span>
      <button onClick={() => saveTrainerName('  Ana   Maria  ')}>
        Salvar nome
      </button>
      <button onClick={() => toggleFavorite(25)}>Alternar favorito</button>
      <button
        onClick={() => {
          toggleFavorite(1);
          toggleFavorite(2);
        }}
      >
        Adicionar dois favoritos
      </button>
    </div>
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

test('normaliza o nome e ignora favoritos inválidos', () => {
  expect(normalizeTrainerName('  Ana   Maria  ')).toBe('Ana Maria');
  expect(parseFavorites('[25,25,-1,"3",null,1.5,1]')).toEqual([25, 1]);
  expect(parseFavorites('invalid')).toEqual([]);
});

test('usa movimento padrão sem gravar configuração desnecessária', async () => {
  render(
    <PreferencesProvider>
      <Harness />
    </PreferencesProvider>,
  );
  await waitFor(() =>
    expect(screen.getByText('movimento padrão')).toBeInTheDocument(),
  );
  expect(localStorage.getItem('pokemerx.motion')).toBeNull();
});

test('respeita a preferência de movimento reduzido do sistema', async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  render(
    <PreferencesProvider>
      <Harness />
    </PreferencesProvider>,
  );
  await waitFor(() =>
    expect(screen.getByText('movimento reduzido')).toBeInTheDocument(),
  );
  expect(localStorage.getItem('pokemerx.motion')).toBeNull();
});

test('adiciona, remove e persiste favoritos e nome do treinador', async () => {
  const view = render(
    <PreferencesProvider>
      <Harness />
    </PreferencesProvider>,
  );
  await waitFor(() => expect(screen.getByText('pronto')).toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Salvar nome' }));
  fireEvent.click(screen.getByRole('button', { name: 'Alternar favorito' }));
  expect(localStorage.getItem('pokemerx.trainer')).toBe('Ana Maria');
  expect(localStorage.getItem('pokemerx.favorites')).toBe('[25]');
  view.unmount();

  render(
    <PreferencesProvider>
      <Harness />
    </PreferencesProvider>,
  );
  await waitFor(() =>
    expect(screen.getByText('Ana Maria')).toBeInTheDocument(),
  );
  expect(screen.getByText('25')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Alternar favorito' }));
  expect(localStorage.getItem('pokemerx.favorites')).toBe('[]');
});

test('mantém duas alterações de favoritos feitas na mesma interação', async () => {
  render(
    <PreferencesProvider>
      <Harness />
    </PreferencesProvider>,
  );
  await waitFor(() => expect(screen.getByText('pronto')).toBeInTheDocument());
  fireEvent.click(
    screen.getByRole('button', { name: 'Adicionar dois favoritos' }),
  );
  expect(screen.getByText('1,2')).toBeInTheDocument();
  expect(localStorage.getItem('pokemerx.favorites')).toBe('[1,2]');
});
