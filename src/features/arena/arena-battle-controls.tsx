import { ArrowLeftRight, LogOut, Swords } from 'lucide-react';
import Link from 'next/link';
import type { BattleMove } from '@/features/arena/battle-engine';
import type { Move } from '@/types/pokemon';

export function ArenaBattleControls({
  moves,
  finished,
  attacksBlocked,
  onMove,
  onOpenRoster,
  onExit,
  onReplay,
  onChooseAnother,
}: {
  moves: BattleMove[];
  finished: boolean;
  attacksBlocked: boolean;
  onMove: (move: Move) => void;
  onOpenRoster: () => void;
  onExit: () => void;
  onReplay: () => void;
  onChooseAnother: () => void;
}) {
  return (
    <div className="arena-command-panel">
      {finished ? (
        <div className="arena-result-actions">
          <button type="button" onClick={onReplay}>
            Tentar novamente
          </button>
          <button type="button" onClick={onChooseAnother}>
            Alterar equipe
          </button>
          <Link href="/favorites">Voltar aos favoritos</Link>
        </div>
      ) : (
        <div className="arena-attack-grid" aria-label="Ataques disponíveis">
          {moves.map(({ move, pp }) => (
            <button
              key={move.id}
              type="button"
              disabled={pp < 1 || attacksBlocked}
              onClick={() => onMove(move)}
              data-type={move.type.name}
            >
              <Swords
                className="arena-move-icon"
                size={16}
                aria-hidden="true"
              />
              <strong>{move.name.replaceAll('-', ' ')}</strong>
              <small>
                PP {pp}/{move.pp} ·{' '}
                {move.damage_class.name === 'physical' ? 'Físico' : 'Especial'}
              </small>
            </button>
          ))}
        </div>
      )}
      <div className="arena-command-bar">
        <button
          type="button"
          className="arena-exit"
          onClick={onOpenRoster}
          aria-haspopup="dialog"
        >
          <ArrowLeftRight size={17} aria-hidden="true" />{' '}
          {finished ? 'Ver equipes' : 'Trocar / Equipes'}
        </button>
        <button type="button" className="arena-exit" onClick={onExit}>
          <LogOut size={17} aria-hidden="true" /> Sair da batalha
        </button>
      </div>
    </div>
  );
}
