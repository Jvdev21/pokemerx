import type { TrainerAvatarId } from '@/features/profile/trainer-profile';

const styles: Record<
  TrainerAvatarId,
  { cap: string; accent: string; hair: string; skin: string; jacket: string }
> = {
  red: {
    cap: '#e33535',
    accent: '#f7f3e8',
    hair: '#3e2c2a',
    skin: '#eabb89',
    jacket: '#e33535',
  },
  blue: {
    cap: '#3579d2',
    accent: '#ffcb05',
    hair: '#332b40',
    skin: '#bd8967',
    jacket: '#3579d2',
  },
  yellow: {
    cap: '#ffcb05',
    accent: '#f7f3e8',
    hair: '#2b302b',
    skin: '#d79d71',
    jacket: '#e3a829',
  },
};

export function TrainerAvatar({
  avatar,
  className = '',
}: {
  avatar: TrainerAvatarId;
  className?: string;
}) {
  const colors = styles[avatar];
  return (
    <svg
      className={`trainer-pixel-avatar ${className}`}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d="M0 0h32v32H0z" fill="#a9d9f5" />
      <path d="M0 24h7v-3h5v2h8v-3h6v3h6v9H0z" fill="#79bd89" />
      <path d="M5 29v-3h3v-3h4v-2h8v2h4v3h3v3z" fill="#192d50" />
      <path d="M8 29v-3h4v-2h8v2h4v3z" fill={colors.jacket} />
      <path d="M13 22h6v4h-6z" fill={colors.skin} />
      <path d="M11 24h3v5h-3zm7 0h3v5h-3z" fill={colors.accent} />
      <path d="M9 11h14v10h-2v2H11v-2H9z" fill={colors.hair} />
      <path d="M11 12h10v9h-2v2h-6v-2h-2z" fill={colors.skin} />
      <path d="M12 17h2v2h-2zm6 0h2v2h-2z" fill="#192d50" />
      <path d="M11 20h2v1h-2zm8 0h2v1h-2z" fill="#d67e79" />
      <path d="M15 21h3v1h-3z" fill="#a76560" />
      <path d="M10 7h12v2h2v5H8V9h2z" fill="#192d50" />
      <path d="M11 8h10v2h2v3H9v-3h2z" fill={colors.cap} />
      <path d="M12 9h8v2h-8z" fill={colors.accent} />
      <path d="M6 13h20v2H6z" fill="#192d50" />
      <path d="M7 13h18v1H7z" fill={colors.cap} />
      {avatar === 'yellow' && (
        <path d="M9 15h3v5H9zm12 0h2v4h-2z" fill={colors.hair} />
      )}
      {avatar === 'blue' && <path d="M20 8h4v4h-4z" fill={colors.accent} />}
    </svg>
  );
}
