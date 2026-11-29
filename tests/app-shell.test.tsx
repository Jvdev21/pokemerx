import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { AppShell } from '@/components/app-shell';
import { PreferencesProvider } from '@/features/profile/preferences';

vi.mock('next/navigation', () => ({ usePathname: () => '/pokedex' }));

afterEach(cleanup);

test('minimiza e expande o menu mantendo rotas, rótulos e página ativa', () => {
  render(
    <PreferencesProvider>
      <AppShell>
        <div>Conteúdo</div>
      </AppShell>
    </PreferencesProvider>,
  );

  const workspace = screen.getByRole('main').parentElement;
  const pokedex = screen.getByRole('link', { name: 'Pokédex' });
  expect(pokedex).toHaveAttribute('aria-current', 'page');
  expect(pokedex).toHaveAttribute('href', '/pokedex');
  fireEvent.click(
    screen.getByRole('button', { name: 'Minimizar menu lateral' }),
  );
  expect(workspace).toHaveClass('workspace--sidebar-collapsed');
  expect(screen.getByRole('link', { name: 'Pokédex' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Expandir menu lateral' }),
  );
  expect(workspace).not.toHaveClass('workspace--sidebar-collapsed');
  expect(screen.getByRole('main')).toHaveTextContent('Conteúdo');
});
