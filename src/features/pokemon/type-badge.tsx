import { Badge } from '@/components/ui/badge';
import { translatePokemonType } from '@/features/pokemon/pokemon-visual';

export function TypeBadge({ type }: { type: string }) {
  return (
    <Badge className="type-badge" data-type={type}>
      {translatePokemonType(type)}
    </Badge>
  );
}
