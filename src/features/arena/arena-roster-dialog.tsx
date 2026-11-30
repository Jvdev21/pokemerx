import type { RefObject } from 'react';
import type { BattleState } from '@/features/arena/battle-engine';
import { PokemonSprite } from '@/features/pokemon/pokemon-sprite';

export function ArenaRosterDialog({
  battle,
  rosterRef,
  canSwitch,
  onSwitch,
}: {
  battle: Pick<
    BattleState,
    'playerTeam' | 'playerIndex' | 'opponentTeam' | 'opponentIndex'
  >;
  rosterRef: RefObject<HTMLDialogElement | null>;
  canSwitch: (index: number) => boolean;
  onSwitch: (index: number) => void;
}) {
  return (
    <dialog
      ref={rosterRef}
      className="arena-roster-dialog"
      aria-labelledby="arena-roster-title"
    >
      <header>
        <h2 id="arena-roster-title">Equipes</h2>
        <button type="button" onClick={() => rosterRef.current?.close()}>
          Fechar
        </button>
      </header>
      <div className="arena-rosters">
        <div aria-label="Sua equipe">
          <strong>Sua equipe</strong>
          {battle.playerTeam.map((member, index) => (
            <button
              key={member.pokemon.id}
              type="button"
              aria-label={`Trocar para ${member.pokemon.name}, HP ${member.hp} de ${member.stats.hp}`}
              aria-pressed={battle.playerIndex === index}
              disabled={!canSwitch(index)}
              onClick={() => {
                rosterRef.current?.close();
                onSwitch(index);
              }}
            >
              <PokemonSprite pokemon={member.pokemon} />
              <span>{member.pokemon.name}</span>
              <small>
                HP {member.hp}/{member.stats.hp}
              </small>
            </button>
          ))}
        </div>
        <div aria-label="Equipe adversária">
          <strong>Adversário</strong>
          {battle.opponentTeam.map((member, index) => (
            <span
              className="arena-roster-foe"
              key={member.pokemon.id}
              data-active={battle.opponentIndex === index}
              data-fainted={member.hp === 0}
            >
              <PokemonSprite pokemon={member.pokemon} />
              <span>{member.pokemon.name}</span>
              <small>
                HP {member.hp}/{member.stats.hp}
              </small>
            </span>
          ))}
        </div>
      </div>
    </dialog>
  );
}
