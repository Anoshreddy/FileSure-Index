import type { SearchFilters } from "../search/search.types";
import { FilterControls } from "./FilterControls";

interface HomeFiltersProps {
  filters: SearchFilters;
  states: string[];
  onChange: (filters: SearchFilters) => void;
  onClear: () => void;
}

export function HomeFilters({
  filters,
  states,
  onChange,
  onClear,
}: HomeFiltersProps) {
  return (
    <div className="homepage-filters" aria-label="Search filters">
      <FilterControls
        filters={filters}
        states={states}
        onChange={onChange}
        onClear={onClear}
      />
    </div>
  );
}
