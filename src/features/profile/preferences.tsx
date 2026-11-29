'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  toggleTeamMember,
  type Difficulty,
} from '@/features/arena/battle-engine';
import {
  AVATARS,
  TRAINER_THEMES,
  EMPTY_PROFILE,
  normalizeTeamIds,
  parseTrainerProfile,
  recordBattle,
  unlockedDifficulties,
  type TrainerAvatarId,
  type TrainerProfile,
  type TrainerTheme,
} from '@/features/profile/trainer-profile';

const TRAINER_KEY = 'pokemerx.trainer';
const FAVORITES_KEY = 'pokemerx.favorites';
const PROFILE_KEY = 'pokemerx.profile';
const LEGACY_ARENA_KEY = 'pokemerx.arena.progress';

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
  avatar: TrainerAvatarId;
  theme: TrainerTheme;
  teamIds: number[];
  arenaWins: number;
  arenaLosses: number;
  badges: Difficulty[];
  unlocked: Difficulty[];
  reducedMotion: boolean;
  saveTrainerName: (name: string) => void;
  saveAvatar: (avatar: TrainerAvatarId) => void;
  saveTheme: (theme: TrainerTheme) => void;
  toggleFavorite: (id: number) => void;
  toggleTeamPokemon: (id: number) => void;
  recordArenaResult: (difficulty: Difficulty, result: 'won' | 'lost') => void;
}

const PreferencesContext = createContext<Preferences | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [trainerName, setTrainerName] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [profile, setProfile] = useState<TrainerProfile>(EMPTY_PROFILE);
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
        const storedFavorites = parseFavorites(
          localStorage.getItem(FAVORITES_KEY),
        );
        setFavorites(storedFavorites);
        setProfile(
          parseTrainerProfile(
            localStorage.getItem(PROFILE_KEY),
            storedFavorites,
            localStorage.getItem(LEGACY_ARENA_KEY),
          ),
        );
      } catch {
        setTrainerName(null);
        setFavorites([]);
        setProfile(EMPTY_PROFILE);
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

  useEffect(() => {
    if (!ready) return;
    const prune = () =>
      setProfile((current) => {
        const teamIds = normalizeTeamIds(current.teamIds, favorites);
        return teamIds.length === current.teamIds.length
          ? current
          : { ...current, teamIds };
      });
    prune();
  }, [favorites, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // The profile remains usable for this session.
    }
  }, [profile, ready]);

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

  function saveAvatar(avatar: TrainerAvatarId) {
    if (!AVATARS.includes(avatar)) return;
    setProfile((current) => ({ ...current, avatar }));
  }

  function saveTheme(theme: TrainerTheme) {
    if (!TRAINER_THEMES.includes(theme)) return;
    setProfile((current) => ({ ...current, theme }));
  }

  function toggleTeamPokemon(id: number) {
    if (!favorites.includes(id)) return;
    setProfile((current) => ({
      ...current,
      teamIds: toggleTeamMember(
        normalizeTeamIds(current.teamIds, favorites),
        id,
      ),
    }));
  }

  function recordArenaResult(difficulty: Difficulty, result: 'won' | 'lost') {
    setProfile((current) => recordBattle(current, difficulty, result));
  }

  return (
    <PreferencesContext.Provider
      value={{
        ready,
        trainerName,
        favorites,
        avatar: profile.avatar,
        theme: profile.theme,
        teamIds: normalizeTeamIds(profile.teamIds, favorites),
        arenaWins: profile.wins,
        arenaLosses: profile.losses,
        badges: profile.badges,
        unlocked: unlockedDifficulties(profile),
        reducedMotion,
        saveTrainerName,
        saveAvatar,
        saveTheme,
        toggleFavorite,
        toggleTeamPokemon,
        recordArenaResult,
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
