const typeNames: Record<string, string> = {
  normal: 'Normal',
  fighting: 'Lutador',
  flying: 'Voador',
  poison: 'Venenoso',
  ground: 'Terra',
  rock: 'Pedra',
  bug: 'Inseto',
  ghost: 'Fantasma',
  steel: 'Aço',
  fire: 'Fogo',
  water: 'Água',
  grass: 'Planta',
  electric: 'Elétrico',
  psychic: 'Psíquico',
  ice: 'Gelo',
  dragon: 'Dragão',
  dark: 'Sombrio',
  fairy: 'Fada',
  stellar: 'Estelar',
  shadow: 'Sombra',
  unknown: 'Tipo indefinido',
};

export function formatPokemonNumber(id: number) {
  return `#${String(id).padStart(3, '0')}`;
}

export function translatePokemonType(type: string) {
  return typeNames[type] ?? type;
}
