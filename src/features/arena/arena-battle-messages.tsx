import { useLayoutEffect, useRef } from 'react';
import {
  DIFFICULTY_LABELS,
  type BattleState,
  type Difficulty,
} from '@/features/arena/battle-engine';
import { BADGE_INFO, BadgeIcon } from '@/features/profile/badges';

export function ArenaBattleMessages({
  battle,
  finished,
  needsSwitch,
  nextUnlocked,
  earnedBadge,
  lossTip,
}: {
  battle: Pick<BattleState, 'result' | 'turn' | 'log'>;
  finished: boolean;
  needsSwitch: boolean;
  nextUnlocked: Difficulty | null;
  earnedBadge: Difficulty | null;
  lossTip: string | null;
}) {
  const messagesRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (messagesRef.current) messagesRef.current.scrollTop = 0;
  }, [battle.log]);
  return (
    <div
      className="arena-dialogue"
      ref={messagesRef}
      aria-live="polite"
      role="region"
      aria-label="Mensagens da batalha"
      tabIndex={0}
    >
      {finished && <h2>{battle.result === 'won' ? 'Vitória!' : 'Derrota'}</h2>}
      {finished && (
        <p>
          Confronto encerrado após {battle.turn - 1}{' '}
          {battle.turn === 2 ? 'turno' : 'turnos'}.
        </p>
      )}
      {battle.result === 'lost' && <p className="arena-tip">Dica: {lossTip}</p>}
      {earnedBadge && (
        <p className="arena-badge-award">
          <BadgeIcon difficulty={earnedBadge} />
          <span>
            Insígnia conquistada:{' '}
            <strong>{BADGE_INFO[earnedBadge].name}</strong>
          </span>
        </p>
      )}
      {battle.result === 'won' && nextUnlocked && (
        <p className="arena-unlock">
          Dificuldade {DIFFICULTY_LABELS[nextUnlocked]} desbloqueada!
        </p>
      )}
      {!finished && needsSwitch && (
        <p>Escolha outro integrante disponível para continuar.</p>
      )}
      {battle.log.map((line, index) => (
        <p key={`${battle.turn}-${index}`}>{line}</p>
      ))}
    </div>
  );
}
