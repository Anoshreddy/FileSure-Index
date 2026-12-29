import { COMPANY_STATUSES, type CompanyStatus } from "../data/company.types";
import type { SearchFilters } from "../search/search.types";

interface FilterRailProps {
  filters: SearchFilters;
  states: string[];
  recordCount: number;
  isOpen: boolean;
  onChange: (filters: SearchFilters) => void;
  onClear: () => void;
  onClose: () => void;
}

export function FilterRail({
  filters,
  states,
  recordCount,
  isOpen,
  onChange,
  onClear,
  onClose,
}: FilterRailProps) {
  const hasFilters = Boolean(filters.state || filters.status);

  return (
    <aside
      className={`filter-rail${isOpen ? " filter-rail--open" : ""}`}
      aria-label="Filter companies"
    >
      <div className="filter-rail__heading">
        <div>
          <p className="section-label">Filter results</p>
          <p className="filter-rail__count">
            {recordCount} companies available
          </p>
        </div>
        <button className="filter-rail__close" type="button" onClick={onClose}>
          Close
        </button>
      </div>

      <label className="filter-field">
        <span>Registered state</span>
        <select
          value={filters.state}
          onChange={(event) =>
            onChange({ ...filters, state: event.target.value })
          }
        >
          <option value="">All states</option>
          {states.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </label>

      <label className="filter-field">
        <span>Company status</span>
        <select
          value={filters.status}
          onChange={(event) =>
            onChange({
              ...filters,
              status: event.target.value as CompanyStatus | "",
            })
          }
        >
          <option value="">All statuses</option>
          {COMPANY_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </label>

      {hasFilters && (
        <button className="filter-clear" type="button" onClick={onClear}>
          Reset filters <span aria-hidden="true">×</span>
        </button>
      )}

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
