'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import {
  defeatTip,
  DIFFICULTY_LABELS,
  type BattleState,
  type Combatant,
  type Difficulty,
} from '@/features/arena/battle-engine';
import { PokemonSprite } from '@/features/pokemon/pokemon-sprite';
import { TypeBadge } from '@/features/pokemon/type-badge';
import { BADGE_INFO, BadgeIcon } from '@/features/profile/badges';
import type { Move } from '@/types/pokemon';

function Health({ combatant }: { combatant: Combatant }) {
  const percent = Math.round((combatant.hp / combatant.stats.hp) * 100);
  return (
    <div className="arena-health">
      <div className="arena-health-title">
        <strong>{combatant.pokemon.name}</strong>
        <span>
          HP {combatant.hp}/{combatant.stats.hp}
        </span>
      </div>
      <div className="type-row">
        {combatant.pokemon.types.map(({ type }) => (
          <TypeBadge key={type.name} type={type.name} />
        ))}
      </div>
      <div
        className="arena-health-track"
        role="progressbar"
        aria-label={`HP de ${combatant.pokemon.name}`}
        aria-valuemin={0}
        aria-valuemax={combatant.stats.hp}
        aria-valuenow={combatant.hp}
      >
        <span
          style={{ width: `${percent}%` }}
          data-low={percent <= 25}
          data-medium={percent > 25 && percent <= 50}
        />
      </div>
    </div>
  );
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
  const finished = battle.result !== 'playing';
  const needsSwitch =
    battle.player.hp === 0 || battle.player.moves.every(({ pp }) => pp === 0);
  return (
    <section
      className="arena-page arena-battle"
      aria-labelledby="arena-battle-title"
    >
      <header className="arena-battle-heading">
        <div>
          <h1 id="arena-battle-title">PokéMERX Arena</h1>
          <p>Dificuldade: {DIFFICULTY_LABELS[difficulty]} · Nível 50</p>
        </div>
        <button type="button" className="arena-exit" onClick={onExit}>
          <ArrowLeft size={17} aria-hidden="true" /> Sair da batalha
        </button>
      </header>
      <div className="arena-field" aria-label="Campo de batalha">
        <div className="arena-mountains" aria-hidden="true" />
        <div className="arena-ground" aria-hidden="true" />
        <div className="arena-opponent-health">
          <Health combatant={battle.opponent} />
        </div>
        <div className="arena-player-health">
          <Health combatant={battle.player} />
        </div>
        <div className="arena-opponent-sprite" data-hit={animating}>
          <PokemonSprite
            pokemon={battle.opponent.pokemon}
            large
            animated={!reducedMotion}
          />
        </div>
        <div className="arena-player-sprite" data-attacking={animating}>
          <PokemonSprite
            pokemon={battle.player.pokemon}
            large
            animated={!reducedMotion}
            back
          />
        </div>
      </div>
      <div className="arena-rosters">
        <div aria-label="Sua equipe">
          <strong>Sua equipe</strong>
          {battle.playerTeam.map((member, index) => (
            <button
              key={member.pokemon.id}
              type="button"
              aria-label={`Trocar para ${member.pokemon.name}, HP ${member.hp} de ${member.stats.hp}`}
              aria-pressed={battle.playerIndex === index}
              disabled={
                finished ||
                animating ||
                battle.playerIndex === index ||
                member.hp === 0 ||
                member.moves.every(({ pp }) => pp === 0)
              }
              onClick={() => onSwitch(index)}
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
      <div className="arena-actions">
        <div className="arena-dialogue" aria-live="polite">
          {finished && (
            <h2>{battle.result === 'won' ? 'Vitória!' : 'Derrota'}</h2>
          )}
          {finished && (
            <p>
              Confronto encerrado após {battle.turn - 1}{' '}
              {battle.turn === 2 ? 'turno' : 'turnos'}.
            </p>
          )}
          {battle.result === 'lost' && (
            <p className="arena-tip">Dica: {defeatTip(battle)}</p>
          )}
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
            {battle.player.moves.map(({ move, pp }) => (
              <button
                key={move.id}
                type="button"
                disabled={pp < 1 || animating || needsSwitch}
                onClick={() => onMove(move)}
                data-type={move.type.name}
              >
                <strong>{move.name.replaceAll('-', ' ')}</strong>
                <small>
                  PP {pp}/{move.pp} ·{' '}
                  {move.damage_class.name === 'physical'
                    ? 'Físico'
                    : 'Especial'}
                </small>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
