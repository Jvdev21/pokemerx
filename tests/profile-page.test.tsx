import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import ProfilePage from '@/app/profile/page';
import { PreferencesProvider } from '@/features/profile/preferences';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

test('cartão mostra perfil, insígnias bloqueadas e permite alterar nome e avatar', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PreferencesProvider>
        <ProfilePage />
      </PreferencesProvider>
    </QueryClientProvider>,
  );
  expect(
    await screen.findByRole('heading', { name: 'Cartão do treinador' }),
  ).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Sem nome' })).toBeInTheDocument();
  expect(screen.getByText(/Equipe incompleta/)).toBeInTheDocument();
  expect(screen.getAllByText('Bloqueada')).toHaveLength(4);
  fireEvent.change(screen.getByLabelText('Nome do treinador'), {
    target: { value: 'Ana' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(screen.getByRole('heading', { name: 'Ana' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('radio', { name: 'Azul · Mystic' }));
  await waitFor(() =>
    expect(
      JSON.parse(localStorage.getItem('pokemerx.profile') ?? '{}'),
    ).toMatchObject({ avatar: 'blue', theme: 'mystic' }),
  );
  expect(screen.getByText('Time Mystic')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Alterar equipe com favoritos'));
  expect(
    screen.getByRole('link', { name: 'Explorar Pokédex' }),
  ).toHaveAttribute('href', '/pokedex');
});

test('perfil apresenta a insígnia conquistada separada das bloqueadas', async () => {
  localStorage.setItem(
    'pokemerx.profile',
    JSON.stringify({
      avatar: 'green',
      theme: 'valor',
      teamIds: [],
      wins: 1,
      losses: 0,
      badges: ['easy'],
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PreferencesProvider>
        <ProfilePage />
      </PreferencesProvider>
    </QueryClientProvider>,
  );
  expect(await screen.findByText('Boulder Badge')).toBeInTheDocument();
  expect(
    screen.getByRole('radio', { name: 'Amarelo · Instinct' }),
  ).toBeChecked();
  expect(screen.getByText('Time Instinct')).toBeInTheDocument();
  expect(screen.getByText('Boulder Badge').closest('li')).toHaveAttribute(
    'data-earned',
    'true',
  );
  expect(screen.getAllByText('Bloqueada')).toHaveLength(3);
  expect(
    screen.getByText(/Dificuldades disponíveis: Fácil, Normal/),
  ).toBeInTheDocument();
});
