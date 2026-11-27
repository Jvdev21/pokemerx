export interface NamedApiResource {
  name: string;
  url: string;
}

export interface ApiList<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Pokemon {
  id: number;
  name: string;
  is_default: boolean;
  species: NamedApiResource;
  types: { slot: number; type: NamedApiResource }[];
  height: number;
  weight: number;
  abilities: { ability: NamedApiResource; is_hidden: boolean }[];
  stats: { base_stat: number; stat: NamedApiResource }[];
  sprites: {
    front_default: string | null;
    other?: {
      'official-artwork'?: { front_default: string | null };
      showdown?: { front_default: string | null };
    };
    versions?: {
      'generation-v'?: {
        'black-white'?: {
          front_default: string | null;
          animated?: { front_default: string | null };
        };
      };
    };
  };
}

export interface PokemonSpecies {
  id: number;
  name: string;
  evolution_chain: { url: string } | null;
  flavor_text_entries: {
    flavor_text: string;
    language: NamedApiResource;
  }[];
  varieties: { is_default: boolean; pokemon: NamedApiResource }[];
}

export interface EvolutionNode {
  species: NamedApiResource;
  evolution_details: EvolutionDetail[];
  evolves_to: EvolutionNode[];
}

export interface EvolutionDetail {
  trigger: NamedApiResource;
  item: NamedApiResource | null;
  held_item: NamedApiResource | null;
  min_level: number | null;
  min_happiness: number | null;
  min_beauty: number | null;
  min_affection: number | null;
  time_of_day: string;
  known_move: NamedApiResource | null;
  known_move_type: NamedApiResource | null;
  location: NamedApiResource | null;
  gender: number | null;
  needs_overworld_rain: boolean;
  needs_multiplayer: boolean;
  near_special_rock: boolean;
  party_species: NamedApiResource | null;
  party_type: NamedApiResource | null;
  relative_physical_stats: number | null;
  trade_species: NamedApiResource | null;
  turn_upside_down: boolean;
  region?: NamedApiResource | null;
  required_pokemon_form?: NamedApiResource | null;
  evolved_pokemon_form?: NamedApiResource | null;
  used_move?: NamedApiResource | null;
  min_move_count?: number | null;
  min_steps?: number | null;
  min_damage_taken?: number | null;
  allowed_natures?: NamedApiResource[] | null;
  condition_expression?: string | null;
}

export interface EvolutionChain {
  id: number;
  chain: EvolutionNode;
}

export interface PokemonType {
  id: number;
  name: string;
  pokemon: { slot: number; pokemon: NamedApiResource }[];
}

export interface Generation {
  id: number;
  name: string;
  pokemon_species: NamedApiResource[];
}
