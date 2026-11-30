import { ARENA_LEVEL, type Combatant } from '@/features/arena/battle-engine';
import { PokemonSprite } from '@/features/pokemon/pokemon-sprite';
import { TypeBadge } from '@/features/pokemon/type-badge';

function Health({ combatant }: { combatant: Combatant }) {
  const percent = Math.round((combatant.hp / combatant.stats.hp) * 100);
  return (
    <div className="arena-health">
      <div className="arena-health-title">
        <strong>{combatant.pokemon.name}</strong>
        <span>Nv. {ARENA_LEVEL}</span>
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
      <small className="arena-health-value">
        HP {combatant.hp}/{combatant.stats.hp}
      </small>
    </div>
  );
}

export function ArenaBattlefield({
  player,
  opponent,
  animating,
  reducedMotion,
}: {
  player: Combatant;
  opponent: Combatant;
  animating: boolean;
  reducedMotion: boolean;
}) {
  return (
    <div className="arena-field" aria-label="Campo de batalha">
      <div className="arena-opponent-health">
        <Health combatant={opponent} />
      </div>
      <div className="arena-player-health">
        <Health combatant={player} />
      </div>
      <div className="arena-opponent-sprite" data-hit={animating}>
        <PokemonSprite
          pokemon={opponent.pokemon}
          large
          animated={!reducedMotion}
        />
      </div>
      <div className="arena-player-sprite" data-attacking={animating}>
        <PokemonSprite
          pokemon={player.pokemon}
          large
          animated={!reducedMotion}
          back
        />
      </div>
    </div>
  );
}
