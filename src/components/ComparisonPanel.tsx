import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import type { CompanyRecord } from "../data/company.types";
import { buildComparisonRows } from "../comparison/comparison";

interface ComparisonPanelProps {
  companies: CompanyRecord[];
  returnFocusRef: RefObject<HTMLButtonElement | null>;
  onRemove: (companyNumber: string) => void;
  onClose: () => void;
}

export function ComparisonPanel({
  companies,
  returnFocusRef,
  onRemove,
  onClose,
}: ComparisonPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const rows = buildComparisonRows(companies);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const focusReturnTarget = returnFocusRef.current;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      focusReturnTarget?.focus();
    };
  }, [onClose, returnFocusRef]);

  return (
    <div
      className="comparison-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={panelRef}
        className="comparison-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="comparison-title"
      >
        <header className="comparison-panel__header">
          <div>
            <p className="section-label">Company comparison</p>
            <h2 id="comparison-title">Read the differences side by side.</h2>
            <p>
              Each column is a separate registered company. Values highlighted
              in orange differ across the selected records.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            className="comparison-panel__close"
            type="button"
            onClick={onClose}
            aria-label="Close company comparison"
          >
            Close <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className="comparison-table-wrap" tabIndex={0}>
          <table className="comparison-table">
            <caption className="sr-only">
              Comparison of {companies.length} selected companies
            </caption>
            <thead>
              <tr>
                <th scope="col">Field</th>
                {companies.map((company) => (
                  <th scope="col" key={company.companyNumber}>
                    <div className="comparison-company-heading">
                      <span>{company.name}</span>
                      <button
                        type="button"
                        onClick={() => onRemove(company.companyNumber)}
                        aria-label={`Remove ${company.name} from comparison`}
                      >
                        Remove
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  className={row.differs ? "comparison-row--different" : ""}
                  key={row.key}
                >
                  <th scope="row">
                    {row.label}
                    {row.differs && (
                      <span className="comparison-difference-label">
                        Differs
                      </span>
                    )}
                  </th>
                  {row.values.map((value, index) => (
                    <td
                      className={
                        row.differs ? "comparison-cell--different" : ""
                      }
                      key={`${row.key}-${companies[index].companyNumber}`}
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer className="comparison-panel__footer">
          <span>Company number is the stable record identity.</span>
          <button type="button" onClick={onClose}>
            Return to results
          </button>
        </footer>
      </section>
    </div>
  );
}
