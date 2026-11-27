'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { usePreferences } from '@/features/profile/preferences';

export default function Home() {
  const router = useRouter();
  const { ready, trainerName, saveTrainerName } = usePreferences();
  const [draft, setDraft] = useState<string | null>(null);

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    if (['q', 'type', 'generation', 'page'].some((key) => search.has(key))) {
      router.replace(`/pokedex${window.location.search}`);
    }
  }, [router]);

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveTrainerName(draft ?? trainerName ?? '');
    router.push('/pokedex');
  }

  return (
    <section className="home-panel" aria-labelledby="home-title">
      <div className="home-content">
        <span className="pokeball home-ball" aria-hidden="true" />
        <h1 id="home-title">
          Poké<span>MERX</span>
        </h1>
        <p>
          Consulte Pokémon, compare atributos, descubra evoluções e guarde seus
          favoritos.
        </p>
        <p className="home-slogan">Explore. Descubra. Evolua.</p>
        <form onSubmit={start} className="trainer-form">
          <label htmlFor="trainer-name">Qual é o seu nome de treinador?</label>
          <input
            id="trainer-name"
            type="text"
            maxLength={32}
            autoComplete="nickname"
            value={draft ?? (ready ? (trainerName ?? '') : '')}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Seu nome (opcional)"
          />
          <div className="home-actions">
            <Button type="submit">Começar exploração</Button>
            <button
              type="button"
              className="text-action"
              onClick={() => {
                saveTrainerName('');
                router.push('/pokedex');
              }}
            >
              Continuar sem nome
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
