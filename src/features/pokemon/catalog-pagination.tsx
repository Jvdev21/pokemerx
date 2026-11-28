import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { visiblePageNumbers } from '@/features/pokemon/catalog-utils';

export function CatalogPagination({
  page,
  totalPages,
  onChange,
  disabled,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  disabled: boolean;
}) {
  if (totalPages <= 1) return null;
  const pages = visiblePageNumbers(page, totalPages);

  return (
    <nav className="pagination-preview" aria-label="Paginação da Pokédex">
      <Button
        variant="secondary"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft size={17} aria-hidden="true" /> Anterior
      </Button>
      <div className="page-number-list">
        {pages.map((number, index) => (
          <span key={number} className="page-number-group">
            {index > 0 && number - pages[index - 1] > 1 && (
              <span className="page-ellipsis" aria-hidden="true">
                …
              </span>
            )}
            <button
              type="button"
              className={number === page ? 'current-page' : 'page-number'}
              aria-label={`Página ${number}`}
              aria-current={number === page ? 'page' : undefined}
              disabled={disabled || number === page}
              onClick={() => onChange(number)}
            >
              {number}
            </button>
          </span>
        ))}
      </div>
      <select
        className="page-select"
        aria-label="Selecionar página"
        value={totalPages ? page : 0}
        disabled={disabled || totalPages === 0}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {totalPages === 0 && <option value={0}>0 / 0</option>}
        {Array.from({ length: totalPages }, (_, index) => (
          <option key={index + 1} value={index + 1}>
            {index + 1} / {totalPages}
          </option>
        ))}
      </select>
      <Button
        variant="secondary"
        disabled={disabled || page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Próxima <ChevronRight size={17} aria-hidden="true" />
      </Button>
    </nav>
  );
}
