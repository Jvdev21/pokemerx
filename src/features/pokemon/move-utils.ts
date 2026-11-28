import type { NamedApiResource, PokemonMove } from '@/types/pokemon';

export function availableMoveVersions(moves: PokemonMove[]) {
  const versions = new Map<string, NamedApiResource>();
  for (const { version_group_details } of moves) {
    for (const { version_group } of version_group_details) {
      versions.set(version_group.name, version_group);
    }
  }
  return [...versions.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function movesForVersion(moves: PokemonMove[], version: string) {
  return moves
    .map(({ move, version_group_details }) => ({
      move,
      conditions: version_group_details.filter(
        ({ version_group }) => version_group.name === version,
      ),
    }))
    .filter(({ conditions }) => conditions.length > 0)
    .sort((a, b) => a.move.name.localeCompare(b.move.name));
}

const methods: Record<string, string> = {
  'level-up': 'Nível',
  machine: 'Máquina',
  egg: 'Ovo',
  tutor: 'Tutor',
};

export function describeLearnMethod(
  detail: PokemonMove['version_group_details'][number],
) {
  const method = detail.move_learn_method.name;
  if (method === 'level-up') return `Nível ${detail.level_learned_at}`;
  return methods[method] ?? method.replaceAll('-', ' ');
}
