import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrandHeader } from "../components/BrandHeader";
import { CompanyResultRow } from "../components/CompanyResultRow";
import { ComparisonBar } from "../components/ComparisonBar";
import { ComparisonPanel } from "../components/ComparisonPanel";
import { FilterRail } from "../components/FilterRail";
import { LookupEmptyState } from "../components/LookupEmptyState";
import { SearchDock } from "../components/SearchDock";
import { SearchExamples } from "../components/SearchExamples";
import {
  MAX_COMPARISON_SELECTIONS,
  clearComparisonSelection,
  removeComparisonSelection,
  toggleComparisonSelection,
} from "../comparison/comparison";
import { loadCompanies } from "../data/csvLoader";
import type { CompanyRecord } from "../data/company.types";
import { buildSearchIndex } from "../search/buildIndex";
import { searchCompanies } from "../search/searchCompanies";
import type { SearchFilters } from "../search/search.types";
import "./app.css";

type DatasetState =
  | { status: "loading"; records: CompanyRecord[] }
  | { status: "ready"; records: CompanyRecord[] }
  | { status: "error"; records: CompanyRecord[]; message: string };

const EMPTY_FILTERS: SearchFilters = { state: "", status: "" };

export default function App() {
  const [dataset, setDataset] = useState<DatasetState>({
    status: "loading",
    records: [],
  });
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedCompanies, setSelectedCompanies] = useState<CompanyRecord[]>(
    [],
  );
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const comparisonButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;

    loadCompanies()
      .then((records) => {
        if (active) setDataset({ status: "ready", records });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : "Unknown dataset error.";
        setDataset({ status: "error", records: [], message });
      });

    return () => {
      active = false;
    };
  }, []);

  const isReady = dataset.status === "ready";
  const index = useMemo(
    () => (isReady ? buildSearchIndex(dataset.records) : null),
    [dataset.records, isReady],
  );
  const response = useMemo(
    () => (index ? searchCompanies(index, query, filters) : null),
    [filters, index, query],
  );
  const states = useMemo(
    () =>
      [...new Set(dataset.records.map((record) => record.state))].sort(
        (left, right) => left.localeCompare(right),
      ),
    [dataset.records],
  );

  const clearLookup = () => {
    setQuery("");
    setFilters(EMPTY_FILTERS);
    setFiltersOpen(false);
  };

  const toggleCompanyComparison = useCallback((company: CompanyRecord) => {
    setSelectedCompanies((selected) =>
      toggleComparisonSelection(selected, company),
    );
  }, []);

  const removeCompanyComparison = useCallback((companyNumber: string) => {
    setSelectedCompanies((selected) =>
      removeComparisonSelection(selected, companyNumber),
    );
  }, []);

  const clearCompanyComparison = useCallback(() => {
    setSelectedCompanies(clearComparisonSelection());
    setComparisonOpen(false);
  }, []);

  const openComparison = useCallback(() => {
    if (selectedCompanies.length >= 2) setComparisonOpen(true);
  }, [selectedCompanies.length]);

  const closeComparison = useCallback(() => {
    setComparisonOpen(false);
  }, []);

  const activeResponse = response ?? {
    status: "empty" as const,
    query: "",
    normalizedQuery: "",
    results: [],
    totalBeforeFilters: 0,
  };
  const isSearchActive = query.trim().length > 0;

  return (
    <div
      className={`app-shell${selectedCompanies.length ? " app-shell--with-comparison" : ""}`}
    >
      <BrandHeader recordCount={dataset.records.length} isReady={isReady} />

      <main
        className={`directory-shell directory-shell--${isSearchActive ? "active" : "initial"}`}
      >
        {!isSearchActive ? (
          <section className="initial-search" aria-labelledby="page-title">
            <h1 id="page-title">Find the right company.</h1>
            <p className="initial-search__description">
              Search registered names, former names and company numbers across
              the demo company index.
            </p>
            <SearchDock
              query={query}
              isReady={isReady}
              variant="landing"
              onQueryChange={setQuery}
              onSubmit={() => undefined}
              onClear={clearLookup}
            />
            <SearchExamples onExample={setQuery} />
            <p className="initial-search__note">
              Demo registry · {dataset.records.length || 600} fictional
              companies
            </p>
          </section>
        ) : (
          <>
            <section className="active-search" aria-label="Company search">
              <SearchDock
                query={query}
                isReady={isReady}
                variant="compact"
                onQueryChange={setQuery}
                onSubmit={() => undefined}
                onClear={clearLookup}
              />
            </section>

            <section
              className="results-workspace"
              aria-label="Company lookup results"
            >
              <div className="mobile-filter-trigger">
                <button type="button" onClick={() => setFiltersOpen(true)}>
                  Refine results <span aria-hidden="true">+</span>
                </button>
              </div>

              {filtersOpen && (
                <button
                  className="filter-backdrop"
                  type="button"
                  aria-label="Close filters"
                  onClick={() => setFiltersOpen(false)}
                />
              )}

              <FilterRail
                filters={filters}
                states={states}
                recordCount={dataset.records.length}
                isOpen={filtersOpen}
                onChange={setFilters}
                onClear={() => setFilters(EMPTY_FILTERS)}
                onClose={() => setFiltersOpen(false)}
              />

              <section className="results-column" aria-live="polite">
                <header className="results-header">
                  <div>
                    <p className="section-label">
                      {activeResponse.status === "too-long"
                        ? "Query note"
                        : "Search results"}
                    </p>
                    <h2>
                      {activeResponse.status === "results"
                        ? `${activeResponse.results.length} ${activeResponse.results.length === 1 ? "record" : "records"} found`
                        : activeResponse.status === "too-long"
                          ? "Search needs editing"
                          : "No records found"}
                    </h2>
                  </div>
                  {activeResponse.status === "results" && (
                    <span className="results-header__query">for “{query}”</span>
                  )}
                </header>

                {dataset.status === "error" ? (
                  <LookupEmptyState
                    variant="no-results"
                    query={dataset.message}
                    onExample={setQuery}
                    onReset={clearLookup}
                    recordCount={0}
                  />
                ) : activeResponse.status === "results" ? (
                  <div className="registry-list">
                    {activeResponse.results.map((result, index) => (
                      <CompanyResultRow
                        key={result.company.companyNumber}
                        result={result}
                        index={index}
                        isSelected={selectedCompanies.some(
                          (company) =>
                            company.companyNumber ===
                            result.company.companyNumber,
                        )}
                        canSelect={
                          selectedCompanies.length <
                            MAX_COMPARISON_SELECTIONS ||
                          selectedCompanies.some(
                            (company) =>
                              company.companyNumber ===
                              result.company.companyNumber,
                          )
                        }
                        onToggleCompare={() =>
                          toggleCompanyComparison(result.company)
                        }
                      />
                    ))}
                  </div>
                ) : (
                  <LookupEmptyState
                    variant={
                      activeResponse.status === "too-long"
                        ? "too-long"
                        : "no-results"
                    }
                    query={query}
                    onExample={setQuery}
                    onReset={clearLookup}
                    recordCount={dataset.records.length}
                  />
                )}
              </section>
            </section>
          </>
        )}
      </main>

      <ComparisonBar
        companies={selectedCompanies}
        compareButtonRef={comparisonButtonRef}
        onRemove={removeCompanyComparison}
        onClear={clearCompanyComparison}
        onCompare={openComparison}
      />

      {comparisonOpen && selectedCompanies.length > 0 && (
        <ComparisonPanel
          companies={selectedCompanies}
          returnFocusRef={comparisonButtonRef}
          onRemove={removeCompanyComparison}
          onClose={closeComparison}
        />
      )}

      <footer className="site-footer" id="method">
        <span>FileSure / index</span>
        <span>Demo dataset · search results are informational</span>
      </footer>
    </div>
  );
}
