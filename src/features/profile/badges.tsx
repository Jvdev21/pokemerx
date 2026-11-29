import { DIFFICULTIES, type Difficulty } from '@/features/arena/battle-engine';

export const BADGE_INFO: Record<
  Difficulty,
  { name: string; region: string; generation: string }
> = {
  easy: { name: 'Boulder Badge', region: 'Kanto', generation: 'I' },
  normal: { name: 'Zephyr Badge', region: 'Johto', generation: 'II' },
  hard: { name: 'Stone Badge', region: 'Hoenn', generation: 'III' },
  master: { name: 'Coal Badge', region: 'Sinnoh', generation: 'IV' },
};

// Original small SVG representations based on the named badges' basic silhouettes.
export function BadgeIcon({ difficulty }: { difficulty: Difficulty }) {
  return (
    <svg
      className="trainer-badge-icon"
      viewBox="0 0 48 48"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {difficulty === 'easy' && (
        <>
          <path d="M12 3h24l9 9v24l-9 9H12l-9-9V12z" fill="#37465d" />
          <path d="M14 8h20l6 6v20l-6 6H14l-6-6V14z" fill="#9ca6b3" />
          <path d="M15 11h15l-12 14-7-4z" fill="#eef3f8" />
        </>
      )}
      {difficulty === 'normal' && (
        <>
          <path
            d="M3 13l17 3 4 8 4-8 17-3-7 14-10 6-4 10-4-10-10-6z"
            fill="#22486d"
          />
          <path
            d="M7 18l12 2 5 12 5-12 12-2-6 9-9 4-2 5-2-5-9-4z"
            fill="#72c7e8"
          />
          <path d="M9 18l10 2 2 5-11-2z" fill="#eafaff" />
        </>
      )}
      {difficulty === 'hard' && (
        <>
          <path d="M8 5h30v8h5v30H10v-8H5V10h3z" fill="#37465d" />
          <path d="M12 9h22v8h5v22H14v-8H9V14h3z" fill="#d3a358" />
          <path d="M15 12h18v5h4v8H13V15h2z" fill="#ffe2a3" />
        </>
      )}
      {difficulty === 'master' && (
        <>
          <path d="M12 3h24l9 9v24l-9 9H12l-9-9V12z" fill="#283950" />
          <path d="M14 8h20l6 6v20l-6 6H14l-6-6V14z" fill="#5c6575" />
          <path d="M10 20h28v8H10z" fill="#e84443" />
          <path d="M10 25h28v3H10z" fill="#182d4d" />
          <path d="M19 19h10v10H19z" fill="#f8f8f4" />
          <path d="M22 22h4v4h-4z" fill="#182d4d" />
        </>
      )}
    </svg>
  );
}

export function BadgeCollection({ earned }: { earned: Difficulty[] }) {
  return (
    <ul className="trainer-badges" aria-label="Insígnias da Arena">
      {DIFFICULTIES.map((difficulty) => {
        const info = BADGE_INFO[difficulty];
        const unlocked = earned.includes(difficulty);
        return (
          <li key={difficulty} data-earned={unlocked}>
            <BadgeIcon difficulty={difficulty} />
            <span>
              <strong>{info.name}</strong>
              <small>
                {info.region} · Geração {info.generation}
              </small>
              <em>{unlocked ? 'Conquistada' : 'Bloqueada'}</em>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
