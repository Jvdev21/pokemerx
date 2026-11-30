'use client';

import { useRef } from 'react';
import { ArenaBattleControls } from '@/features/arena/arena-battle-controls';
import { ArenaBattleMessages } from '@/features/arena/arena-battle-messages';
import { ArenaBattlefield } from '@/features/arena/arena-battlefield';
import { ArenaRosterDialog } from '@/features/arena/arena-roster-dialog';
import {
  availableMoves,
  defeatTip,
  DIFFICULTY_LABELS,
  type BattleState,
  type Combatant,
  type Difficulty,
} from '@/features/arena/battle-engine';
import type { Move } from '@/types/pokemon';

function combatantNeedsReplacement(combatant: Combatant) {
  return combatant.hp === 0 || availableMoves(combatant).length === 0;
}

export function ArenaBattle({
  battle,
  difficulty,
  nextUnlocked,
  earnedBadge,
  animating,
  reducedMotion,
  onMove,
  onSwitch,
  onExit,
  onReplay,
  onChooseAnother,
}: {
  battle: BattleState;
  difficulty: Difficulty;
  nextUnlocked: Difficulty | null;
  earnedBadge: Difficulty | null;
  animating: boolean;
  reducedMotion: boolean;
  onMove: (move: Move) => void;
  onSwitch: (index: number) => void;
  onExit: () => void;
  onReplay: () => void;
  onChooseAnother: () => void;
}) {
  const rosterRef = useRef<HTMLDialogElement>(null);
  const finished = battle.result !== 'playing';
  const needsSwitch = combatantNeedsReplacement(battle.player);
  function canSwitch(index: number) {
    return (
      !finished &&
      !animating &&
      battle.playerIndex !== index &&
      !combatantNeedsReplacement(battle.playerTeam[index])
    );
  }
  return (
    <section
      className="arena-page arena-battle"
      aria-labelledby="arena-battle-title"
    >
      <header className="arena-battle-heading">
        <div>
          <h1 id="arena-battle-title">PokéMERX Arena</h1>
          <p>Dificuldade: {DIFFICULTY_LABELS[difficulty]}</p>
        </div>
      </header>
      <ArenaBattlefield
        player={battle.player}
        opponent={battle.opponent}
        animating={animating}
        reducedMotion={reducedMotion}
      />
      <ArenaRosterDialog
        battle={battle}
        rosterRef={rosterRef}
        canSwitch={canSwitch}
        onSwitch={onSwitch}
      />
      <div className="arena-actions">
        <ArenaBattleControls
          moves={battle.player.moves}
          finished={finished}
          attacksBlocked={animating || needsSwitch}
          onMove={onMove}
          onOpenRoster={() => rosterRef.current?.showModal()}
          onExit={onExit}
          onReplay={onReplay}
          onChooseAnother={onChooseAnother}
        />
        <ArenaBattleMessages
          battle={battle}
          finished={finished}
          needsSwitch={needsSwitch}
          nextUnlocked={nextUnlocked}
          earnedBadge={earnedBadge}
          lossTip={battle.result === 'lost' ? defeatTip(battle) : null}
        />
      </div>
    </section>
  );
}
