import { COMPANY_STATUSES, type CompanyStatus } from "../data/company.types";
import type { SearchFilters } from "../search/search.types";

interface FilterControlsProps {
  filters: SearchFilters;
  states: string[];
  onChange: (filters: SearchFilters) => void;
  onClear: () => void;
}

export function FilterControls({
  filters,
  states,
  onChange,
  onClear,
}: FilterControlsProps) {
  const hasFilters = Boolean(filters.state || filters.status);

  return (
    <>
      <label className="filter-field">
        <span>Registered State</span>
        <select
          value={filters.state}
          onChange={(event) =>
            onChange({ ...filters, state: event.target.value })
          }
        >
          <option value="">All States</option>
          {states.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </label>

      <label className="filter-field">
        <span>Company Status</span>
        <select
          value={filters.status}
          onChange={(event) =>
            onChange({
              ...filters,
              status: event.target.value as CompanyStatus | "",
            })
          }
        >
          <option value="">All Statuses</option>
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
    </>
  );
}
