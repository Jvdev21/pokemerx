import type { PokemonSpecies } from '@/types/pokemon';

export function getDescription(species: PokemonSpecies) {
  const entries = species.flavor_text_entries.map((entry) => ({
    language: entry.language.name,
    text: entry.flavor_text
      .replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  }));
  return (
    entries.find(({ language, text }) => language === 'pt' && text) ??
    entries.find(({ language, text }) => language === 'en' && text) ??
    null
  );
}
