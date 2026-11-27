'use client';

import { CircleDot, Home, Info, Pencil, Star } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Container } from '@/components/ui/container';
import { usePreferences } from '@/features/profile/preferences';

const navigation = [
  { label: 'Início', icon: Home, href: '/' },
  { label: 'Pokédex', icon: CircleDot, href: '/pokedex' },
  { label: 'Favoritos', icon: Star, href: '/favorites' },
  { label: 'Sobre', icon: Info, href: '/about' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { ready, trainerName, favorites } = usePreferences();

  return (
    <div className="site-shell">
      <header className="site-topbar">
        <Container className="topbar-inner">
          <Link
            href="/"
            className="topbar-brand"
            aria-label="PokéMERX — Início"
          >
            <span className="pokeball brand-ball" aria-hidden="true" />
            <strong>
              Poké<span>MERX</span>
            </strong>
          </Link>
          <div className="trainer-greeting">
            <span className="pokeball trainer-avatar" aria-hidden="true" />
            <div className="trainer-copy">
              <p>
                Bem-vindo de volta,
                <strong>
                  {ready && trainerName ? (
                    <>
                      Treinador <mark>{trainerName}</mark>!
                    </>
                  ) : (
                    'treinador!'
                  )}
                </strong>
              </p>
              <Link href="/" className="trainer-edit">
                <Pencil size={12} aria-hidden="true" />
                Alterar nome
              </Link>
            </div>
          </div>
        </Container>
      </header>

      <Container className="workspace">
        <aside className="sidebar" aria-label="Navegação principal">
          <p className="sidebar-title">Menu principal</p>
          <nav aria-label="Seções">
            {navigation.map(({ label, icon: Icon, href }) => (
              <Link
                key={href}
                href={href}
                className={`sidebar-link${pathname === href ? ' is-active' : ''}`}
                aria-current={pathname === href ? 'page' : undefined}
                aria-label={label}
              >
                <span className="sidebar-icon" aria-hidden="true">
                  {href === '/pokedex' ? (
                    <span className="pokeball nav-ball" />
                  ) : (
                    <Icon size={21} strokeWidth={2.7} />
                  )}
                </span>
                <span>{label}</span>
                {href === '/favorites' && ready && (
                  <span
                    className="nav-count"
                    aria-label={`${favorites.length} favoritos`}
                  >
                    {favorites.length}
                  </span>
                )}
              </Link>
            ))}
          </nav>
          <div className="sidebar-scene" aria-hidden="true">
            <span className="sidebar-scene-label">
              EXPLORE. DESCUBRA. EVOLUA.
            </span>
          </div>
        </aside>

        <main className="workspace-main">{children}</main>
      </Container>

      <footer className="site-footer">
        <Container className="footer-inner">
          <span>PokéMERX</span>
          <span>
            Projeto não oficial · Desafio MERX Energia 2026 · Dados: PokéAPI
          </span>
        </Container>
      </footer>
    </div>
  );
}
