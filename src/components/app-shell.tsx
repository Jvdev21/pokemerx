'use client';

import {
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Home,
  Info,
  Menu,
  Pencil,
  Star,
  Swords,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Container } from '@/components/ui/container';
import { usePreferences } from '@/features/profile/preferences';
import { TrainerAvatar } from '@/features/profile/trainer-avatar';

const navigation = [
  { label: 'Início', icon: Home, href: '/' },
  { label: 'Pokédex', icon: CircleDot, href: '/pokedex' },
  { label: 'Favoritos', icon: Star, href: '/favorites' },
  { label: 'Arena', icon: Swords, href: '/arena' },
  { label: 'Sobre', icon: Info, href: '/about' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { ready, trainerName, favorites, avatar, theme } = usePreferences();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [arenaMenuOpen, setArenaMenuOpen] = useState(false);

  return (
    <div className="site-shell" data-arena-menu-open={arenaMenuOpen}>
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
          <div className="trainer-greeting" data-theme={theme}>
            <Link
              href="/profile"
              className="trainer-greeting-link"
              aria-label="Abrir perfil do treinador"
            >
              <TrainerAvatar avatar={avatar} />
              <span className="trainer-copy">
                <span className="trainer-welcome">Bem-vindo de volta,</span>
                <strong>
                  {ready && trainerName ? (
                    <>
                      Treinador <mark>{trainerName}</mark>!
                    </>
                  ) : (
                    'treinador!'
                  )}
                </strong>
              </span>
            </Link>
            <Link href="/profile#trainer-name" className="trainer-edit">
              <Pencil size={12} aria-hidden="true" /> Alterar nome
            </Link>
          </div>
          <button
            type="button"
            className="arena-mobile-menu"
            aria-label="Menu principal"
            aria-expanded={arenaMenuOpen}
            aria-controls="site-sidebar"
            onClick={() => setArenaMenuOpen((open) => !open)}
          >
            <Menu size={24} aria-hidden="true" />
          </button>
        </Container>
      </header>

      <Container
        className={`workspace${sidebarCollapsed ? ' workspace--sidebar-collapsed' : ''}`}
      >
        <aside
          id="site-sidebar"
          className="sidebar"
          aria-label="Navegação principal"
        >
          <div className="sidebar-heading">
            <p className="sidebar-title">Menu principal</p>
            <button
              type="button"
              className="sidebar-toggle"
              aria-label={
                sidebarCollapsed
                  ? 'Expandir menu lateral'
                  : 'Minimizar menu lateral'
              }
              aria-expanded={!sidebarCollapsed}
              title={
                sidebarCollapsed
                  ? 'Expandir menu lateral'
                  : 'Minimizar menu lateral'
              }
              onClick={() => setSidebarCollapsed((current) => !current)}
            >
              {sidebarCollapsed ? (
                <ChevronRight size={18} aria-hidden="true" />
              ) : (
                <ChevronLeft size={18} aria-hidden="true" />
              )}
            </button>
          </div>
          <nav aria-label="Seções">
            {navigation.map(({ label, icon: Icon, href }) => (
              <Link
                key={href}
                href={href}
                className={`sidebar-link${pathname === href ? ' is-active' : ''}`}
                aria-current={pathname === href ? 'page' : undefined}
                aria-label={
                  href === '/favorites' && ready
                    ? `${label}, ${favorites.length} favoritos`
                    : label
                }
                title={label}
                onClick={() => setArenaMenuOpen(false)}
              >
                <span className="sidebar-icon" aria-hidden="true">
                  {href === '/pokedex' ? (
                    <span className="pokeball nav-ball" />
                  ) : (
                    <Icon size={21} strokeWidth={2.7} />
                  )}
                </span>
                <span className="sidebar-label">{label}</span>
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
        </aside>

        <main className="workspace-main">{children}</main>
      </Container>
    </div>
  );
}
