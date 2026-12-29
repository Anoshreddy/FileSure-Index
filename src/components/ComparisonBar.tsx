import type { RefObject } from "react";
import type { CompanyRecord } from "../data/company.types";
import { MAX_COMPARISON_SELECTIONS } from "../comparison/comparison";

interface ComparisonBarProps {
  companies: CompanyRecord[];
  compareButtonRef: RefObject<HTMLButtonElement | null>;
  onRemove: (companyNumber: string) => void;
  onClear: () => void;
  onCompare: () => void;
}

export function ComparisonBar({
  companies,
  compareButtonRef,
  onRemove,
  onClear,
  onCompare,
}: ComparisonBarProps) {
  if (companies.length === 0) return null;

  const canCompare = companies.length >= 2;

  return (
    <aside
      className="comparison-bar"
      aria-label="Selected companies for comparison"
    >
      <div className="comparison-bar__intro">
        <p className="section-label">Compare records</p>
        <p>
          {companies.length} of {MAX_COMPARISON_SELECTIONS} selected
        </p>
      </div>

      <div
        className="comparison-bar__selections"
        aria-label="Selected companies"
      >
        {companies.map((company) => (
          <span className="comparison-chip" key={company.companyNumber}>
            <span className="comparison-chip__name">{company.name}</span>
            <button
              type="button"
              onClick={() => onRemove(company.companyNumber)}
              aria-label={`Remove ${company.name} from comparison`}
            >
              ×
            </button>
          </span>
        ))}
      </div>

      <div className="comparison-bar__actions">
        <button
          ref={compareButtonRef}
          className="comparison-bar__compare"
          type="button"
          disabled={!canCompare}
          onClick={onCompare}
        >
          Compare {companies.length}
          <span aria-hidden="true">↗</span>
        </button>
        <button
          className="comparison-bar__clear"
          type="button"
          onClick={onClear}
        >
          Clear all
        </button>
      </div>
    </aside>
  );
}
