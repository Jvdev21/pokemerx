'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

const TRAINER_KEY = 'pokemerx.trainer';
const FAVORITES_KEY = 'pokemerx.favorites';

export function normalizeTrainerName(value: string) {
  return value.trim().replace(/\s+/g, ' ').slice(0, 32);
}

export function parseFavorites(value: string | null): number[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? [
          ...new Set(
            parsed.filter(
              (id): id is number => Number.isSafeInteger(id) && id > 0,
            ),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}

interface Preferences {
  ready: boolean;
  trainerName: string | null;
  favorites: number[];
  reducedMotion: boolean;
  saveTrainerName: (name: string) => void;
  toggleFavorite: (id: number) => void;
}

const PreferencesContext = createContext<Preferences | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [trainerName, setTrainerName] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const readMotion = () => setReducedMotion(media?.matches ?? false);
    const read = () => {
      try {
        const storedName = localStorage.getItem(TRAINER_KEY);
        setTrainerName(
          storedName === null ? null : normalizeTrainerName(storedName),
        );
        setFavorites(parseFavorites(localStorage.getItem(FAVORITES_KEY)));
      } catch {
        setTrainerName(null);
        setFavorites([]);
      }
      setReady(true);
    };
    read();
    readMotion();
    window.addEventListener('storage', read);
    media?.addEventListener('change', readMotion);
    return () => {
      window.removeEventListener('storage', read);
      media?.removeEventListener('change', readMotion);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Keep immediate feedback even if persistence is unavailable.
    }
  }, [favorites, ready]);

  function saveTrainerName(name: string) {
    const normalized = normalizeTrainerName(name);
    setTrainerName(normalized);
    try {
      localStorage.setItem(TRAINER_KEY, normalized);
    } catch {
      // The current session still works when storage is unavailable.
    }
  }

  function toggleFavorite(id: number) {
    if (!Number.isSafeInteger(id) || id < 1) return;
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }

  return (
    <PreferencesContext.Provider
      value={{
        ready,
        trainerName,
        favorites,
        reducedMotion,
        saveTrainerName,
        toggleFavorite,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('PreferencesProvider não encontrado.');
  return context;
}
