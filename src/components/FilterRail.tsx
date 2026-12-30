import type { SearchFilters } from "../search/search.types";
import { FilterControls } from "./FilterControls";

interface FilterRailProps {
  filters: SearchFilters;
  states: string[];
  isOpen: boolean;
  onChange: (filters: SearchFilters) => void;
  onClear: () => void;
  onClose: () => void;
}

export function FilterRail({
  filters,
  states,
  isOpen,
  onChange,
  onClear,
  onClose,
}: FilterRailProps) {
  return (
    <aside
      className={`filter-rail${isOpen ? " filter-rail--open" : ""}`}
      aria-label="Filter companies"
    >
      <div className="filter-rail__heading">
        <div>
          <p className="section-label">Filter results</p>
        </div>
        <button className="filter-rail__close" type="button" onClick={onClose}>
          Close
        </button>
      </div>

      <FilterControls
        filters={filters}
        states={states}
        onChange={onChange}
        onClear={onClear}
      />

      <div className="filter-rail__note">
        <span className="section-label">Reading the results</span>
        <p>
          Every row is a separate registered company. Similar names are never
          merged.
        </p>
      </div>
    </aside>
  );
}
