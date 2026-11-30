import { DIFFICULTIES, type Difficulty } from '@/features/arena/battle-engine';

export const AVATARS = ['red', 'blue', 'yellow'] as const;
export type TrainerAvatarId = (typeof AVATARS)[number];
export const AVATAR_TEAMS = {
  red: 'valor',
  blue: 'mystic',
  yellow: 'instinct',
} as const;
export type TrainerTheme = (typeof AVATAR_TEAMS)[TrainerAvatarId];

export interface TrainerProfile {
  avatar: TrainerAvatarId;
  theme: TrainerTheme;
  teamIds: number[];
  wins: number;
  losses: number;
  badges: Difficulty[];
}

export const EMPTY_PROFILE: TrainerProfile = {
  avatar: 'red',
  theme: AVATAR_TEAMS.red,
  teamIds: [],
  wins: 0,
  losses: 0,
  badges: [],
};

export function normalizeTeamIds(value: unknown, favorites: number[]) {
  if (!Array.isArray(value)) return [];
  const allowed = new Set(favorites);
  return [
    ...new Set(
      value.filter(
        (id): id is number =>
          Number.isSafeInteger(id) && id > 0 && allowed.has(id),
      ),
    ),
  ].slice(0, 3);
}

export function parseArenaProgress(value: string | null): Difficulty[] {
  if (!value) return ['easy'];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return ['easy'];
    const firstMissing = DIFFICULTIES.findIndex(
      (difficulty) => !parsed.includes(difficulty),
    );
    return DIFFICULTIES.slice(
      0,
      firstMissing < 0 ? 4 : Math.max(1, firstMissing),
    );
  } catch {
    return ['easy'];
  }
}

export function unlockedDifficulties(profile: TrainerProfile) {
  const firstMissing = DIFFICULTIES.findIndex(
    (difficulty) => !profile.badges.includes(difficulty),
  );
  return DIFFICULTIES.slice(
    0,
    firstMissing < 0 ? 4 : Math.min(4, firstMissing + 1),
  );
}

export function parseTrainerProfile(
  raw: string | null,
  favorites: number[],
  legacyProgress: string | null = null,
): TrainerProfile {
  if (raw) {
    try {
      const data: unknown = JSON.parse(raw);
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        const item = data as Record<string, unknown>;
        const avatar =
          item.avatar === 'green'
            ? 'yellow'
            : (AVATARS.find((value) => value === item.avatar) ?? 'red');
        const savedBadges: unknown[] = Array.isArray(item.badges)
          ? item.badges
          : [];
        const badges = DIFFICULTIES.filter(
          (difficulty, index) =>
            savedBadges.includes(difficulty) &&
            DIFFICULTIES.slice(0, index + 1).every((level) =>
              savedBadges.includes(level),
            ),
        );
        const count = (value: unknown) =>
          Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : 0;
        return {
          avatar,
          theme: AVATAR_TEAMS[avatar],
          teamIds: normalizeTeamIds(item.teamIds, favorites),
          wins: Math.max(count(item.wins), badges.length),
          losses: count(item.losses),
          badges,
        };
      }
    } catch {
      // Fall through to the previous Arena progress.
    }
  }
  const badges = parseArenaProgress(legacyProgress).slice(0, -1);
  return { ...EMPTY_PROFILE, badges, wins: badges.length };
}

export function recordBattle(
  profile: TrainerProfile,
  difficulty: Difficulty,
  result: 'won' | 'lost',
) {
  if (!unlockedDifficulties(profile).includes(difficulty)) return profile;
  if (result === 'lost') return { ...profile, losses: profile.losses + 1 };
  const badges = profile.badges.includes(difficulty)
    ? profile.badges
    : [...profile.badges, difficulty];
  return { ...profile, wins: profile.wins + 1, badges };
}
