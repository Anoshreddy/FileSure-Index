interface LookupEmptyStateProps {
  variant: "initial" | "no-results" | "too-long";
  query: string;
  onExample: (query: string) => void;
  onReset: () => void;
}

export function LookupEmptyState({
  variant,
  query,
  onExample,
  onReset,
}: LookupEmptyStateProps) {
  if (variant === "too-long") {
    return (
      <section
        className="lookup-state lookup-state--warning"
        aria-live="polite"
      >
        <p className="section-label">Query note / too long</p>
        <h2>That search note is longer than the index can safely process.</h2>
        <p>
          Nothing was shortened or searched approximately. Remove some wording
          and try again with a company name or registration number.
        </p>
        <div className="lookup-state__actions">
          <button type="button" onClick={onReset}>
            Clear search
          </button>
          <span>{query.length} characters entered</span>
        </div>
      </section>
    );
  }

  if (variant === "no-results") {
    return (
      <section
        className="lookup-state lookup-state--no-results"
        aria-live="polite"
      >
        <p className="section-label">No entry under this search</p>
        <h2>
          {query
            ? `No registered match for “${query}”.`
            : "No records match the selected filters."}
        </h2>
        <p>
          Try fewer words, a previous company name or the complete registration
          number. Active filters may also be narrowing the result set.
        </p>
        <div className="lookup-state__actions">
          <button type="button" onClick={onReset}>
            Reset lookup
          </button>
          <button
            type="button"
            className="lookup-state__quiet"
            onClick={() => onExample("Everline Foods Pvt Ltd")}
          >
            Try a previous name
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="lookup-state lookup-state--initial" aria-live="polite">
      <div className="lookup-state__index">OPEN / 00</div>
      <p className="section-label">Begin with what you know</p>
      <h2>The registry is ready when you are.</h2>
      <p>
        Search registered names, former names or company numbers. Results
        explain whether the match came from the current name, a former name or
        the company number.
      </p>
      <div className="example-list" aria-label="Search examples">
        <button
          type="button"
          onClick={() => onExample("Bluepeak Infra India Limited")}
        >
          <span>Current name</span>
          Bluepeak Infra India Limited
        </button>
        <button
          type="button"
          onClick={() => onExample("Everline Foods Pvt Ltd")}
        >
          <span>Previous name</span>
          Everline Foods Pvt Ltd
        </button>
        <button
          type="button"
          onClick={() => onExample("U63241UP2023PTC100000")}
        >
          <span>Company number</span>
          U63241UP2023PTC100000
        </button>
      </div>
    </section>
  );
}
