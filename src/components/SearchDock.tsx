import { MAX_QUERY_LENGTH } from "../search/searchCompanies";

interface SearchDockProps {
  query: string;
  isReady: boolean;
  variant?: "landing" | "compact";
  onQueryChange: (query: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export function SearchDock({
  query,
  isReady,
  variant,
  onQueryChange,
  onSubmit,
  onClear,
}: SearchDockProps) {
  const isTooLong = query.length > MAX_QUERY_LENGTH;
  const showQueryCount = query.length >= MAX_QUERY_LENGTH * 0.8;

  return (
    <form
      className={`search-dock${variant ? ` search-dock--${variant}` : ""}`}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="search-dock__field">
        <span className="search-dock__symbol" aria-hidden="true">
          <svg viewBox="0 0 24 24" focusable="false">
            <circle cx="10.8" cy="10.8" r="6.3" />
            <path d="m16 16 5 5" />
          </svg>
        </span>
        <label className="sr-only" htmlFor="company-query">
          Search current names, previous names or company numbers
        </label>
        <input
          id="company-query"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search a registered name, former name or number"
          disabled={!isReady}
          aria-describedby="query-help"
          autoComplete="off"
          spellCheck={false}
        />
        {query && (
          <button
            className="search-dock__clear"
            type="button"
            onClick={onClear}
          >
            Clear
          </button>
        )}
        <button
          className="search-dock__submit"
          type="submit"
          disabled={!isReady}
        >
          Search <span aria-hidden="true">↵</span>
        </button>
      </div>
      <div className="search-dock__meta" id="query-help">
        <span>Searches current names</span>
        <span>Previous names</span>
        <span>Company numbers</span>
        {showQueryCount && (
          <span
            className={
              isTooLong ? "query-count query-count--alert" : "query-count"
            }
          >
            {query.length}/{MAX_QUERY_LENGTH}
          </span>
        )}
      </div>
    </form>
  );
}
