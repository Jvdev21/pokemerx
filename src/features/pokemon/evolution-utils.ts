import { getResourceId } from '@/features/pokemon/catalog-data';
import type { EvolutionDetail, EvolutionNode } from '@/types/pokemon';

export interface EvolutionStage {
  id: number;
  name: string;
  conditions: string[];
  children: EvolutionStage[];
}

const readable = (name: string) => name.replaceAll('-', ' ');

export function describeEvolution(detail: EvolutionDetail) {
  const parts: string[] = [];
  const add = (value: string | null | undefined) => {
    if (value) parts.push(value);
  };

  add(detail.item && `Usar ${readable(detail.item.name)}`);
  add(detail.min_level ? `Nível ${detail.min_level}` : null);
  add(detail.held_item && `Segurar ${readable(detail.held_item.name)}`);
  add(detail.min_happiness ? `Felicidade ${detail.min_happiness}+` : null);
  add(detail.min_beauty ? `Beleza ${detail.min_beauty}+` : null);
  add(detail.min_affection ? `Afeição ${detail.min_affection}+` : null);
  add(detail.time_of_day && `Período: ${readable(detail.time_of_day)}`);
  add(detail.known_move && `Conhecer ${readable(detail.known_move.name)}`);
  add(
    detail.known_move_type &&
      `Golpe do tipo ${readable(detail.known_move_type.name)}`,
  );
  add(detail.location && `Local: ${readable(detail.location.name)}`);
  add(detail.gender === 1 ? 'Fêmea' : detail.gender === 2 ? 'Macho' : null);
  add(detail.needs_overworld_rain ? 'Chuva' : null);
  add(detail.needs_multiplayer ? 'Multijogador' : null);
  add(detail.near_special_rock ? 'Perto de rocha especial' : null);
  add(
    detail.party_species && `Equipe com ${readable(detail.party_species.name)}`,
  );
  add(
    detail.party_type && `Equipe com tipo ${readable(detail.party_type.name)}`,
  );
  add(detail.relative_physical_stats === 1 ? 'Ataque maior que defesa' : null);
  add(detail.relative_physical_stats === -1 ? 'Defesa maior que ataque' : null);
  add(detail.relative_physical_stats === 0 ? 'Ataque igual à defesa' : null);
  add(
    detail.trade_species && `Trocar por ${readable(detail.trade_species.name)}`,
  );
  add(detail.turn_upside_down ? 'Virar o dispositivo' : null);
  add(detail.region && `Região: ${readable(detail.region.name)}`);
  add(
    detail.required_pokemon_form &&
      `Forma: ${readable(detail.required_pokemon_form.name)}`,
  );
  add(detail.used_move && `Usar ${readable(detail.used_move.name)}`);
  add(
    detail.min_move_count ? `Usar golpe ${detail.min_move_count} vezes` : null,
  );
  add(detail.min_steps ? `${detail.min_steps} passos` : null);
  add(
    detail.min_damage_taken
      ? `Receber ${detail.min_damage_taken} de dano`
      : null,
  );
  add(
    detail.allowed_natures?.length
      ? `Natureza: ${detail.allowed_natures.map(({ name }) => readable(name)).join(', ')}`
      : null,
  );
  add(detail.condition_expression);

  if (detail.trigger.name === 'trade') parts.unshift('Troca');
  if (detail.trigger.name === 'shed') parts.unshift('Casco vazio');
  if (detail.trigger.name === 'level-up' && parts.length === 0)
    parts.push('Subir de nível');
  if (parts.length === 0) parts.push(readable(detail.trigger.name));
  return parts.join(' · ');
}

export function mapEvolutionChain(node: EvolutionNode): EvolutionStage {
  return {
    id: getResourceId(node.species.url, 'pokemon-species'),
    name: node.species.name,
    conditions: [...new Set(node.evolution_details.map(describeEvolution))],
    children: node.evolves_to.map(mapEvolutionChain),
  };
}

export function evolutionIds(stage: EvolutionStage): number[] {
  return [stage.id, ...stage.children.flatMap(evolutionIds)];
}
