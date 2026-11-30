import type { Metadata } from 'next';
import { Inter, Press_Start_2P } from 'next/font/google';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { PreferencesProvider } from '@/features/profile/preferences';
import { QueryProvider } from '@/providers/query-provider';
import './globals.css';
import '@/features/arena/arena-battle.css';
import '@/features/arena/arena-selection.css';
import '@/features/pokemon/catalog-filters.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});
const pressStart = Press_Start_2P({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-pixel',
});

export const metadata: Metadata = {
  title: 'PokéMERX — Explore. Descubra. Evolua.',
  description:
    'Pokédex criada para o desafio frontend MERX Energia 2026, com dados da PokéAPI.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${pressStart.variable}`}
      data-scroll-behavior="smooth"
    >
      <body>
        <QueryProvider>
          <PreferencesProvider>
            <AppShell>{children}</AppShell>
          </PreferencesProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
