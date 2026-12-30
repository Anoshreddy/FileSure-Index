import type { SearchResult } from "../search/search.types";

interface CompanyResultRowProps {
  result: SearchResult;
  index: number;
  isSelected: boolean;
  canSelect: boolean;
  onToggleCompare: () => void;
}

function getPrimaryEvidence(result: SearchResult) {
  return (
    [...result.evidence].sort((left, right) => {
      if (left.kind === "exact" && right.kind !== "exact") return -1;
      if (left.kind !== "exact" && right.kind === "exact") return 1;
      return left.field === "currentName" ? -1 : 1;
    })[0] ?? null
  );
}

function getStatusClass(status: string): string {
  return `status-word status-word--${status.toLowerCase().replace(/\s+/g, "-")}`;
}

export function CompanyResultRow({
  result,
  index,
  isSelected,
  canSelect,
  onToggleCompare,
}: CompanyResultRowProps) {
  const primaryEvidence = getPrimaryEvidence(result);
  const isCompanyNumberMatch = primaryEvidence?.field === "companyNumber";
  const isPrevious = primaryEvidence?.field === "previousName";
  const isFuzzyName =
    !isCompanyNumberMatch && primaryEvidence?.kind === "fuzzy";
  const isPartialName =
    !isCompanyNumberMatch &&
    (primaryEvidence?.kind === "prefix" || primaryEvidence?.kind === "token");
  const isApproximateIdentifier =
    primaryEvidence?.kind === "approximateIdentifier";
  const matchClass = !primaryEvidence
    ? "match-flag--filtered"
    : isApproximateIdentifier
      ? "match-flag--possible"
      : isFuzzyName
        ? "match-flag--possible"
        : isCompanyNumberMatch
          ? "match-flag--current"
          : isPrevious
            ? "match-flag--former"
            : "match-flag--current";
  const matchLabel = !primaryEvidence
    ? "Filtered result"
    : isApproximateIdentifier
      ? "Possible number match"
      : isCompanyNumberMatch
        ? primaryEvidence.kind === "exact"
          ? "Company number match"
          : "Partial number match"
        : isPrevious
          ? isFuzzyName
            ? "Possible previous name match"
            : isPartialName
              ? "Partial previous name match"
              : "Previous name match"
          : isFuzzyName
            ? "Possible name match"
            : isPartialName
              ? "Partial name match"
              : "Current name match";

  return (
    <article className="registry-entry">
      <div className="registry-entry__number" aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </div>

      <div className="registry-entry__main">
        <div className={`match-flag ${matchClass}`}>
          <span className="match-flag__mark" aria-hidden="true" />
          {matchLabel}
        </div>
        <h3>{result.company.name}</h3>
        {isPrevious && result.company.oldName && (
          <p className="registry-entry__former">
            Formerly <strong>{result.company.oldName}</strong>
          </p>
        )}
        {isApproximateIdentifier && primaryEvidence && (
          <p className="registry-entry__former">
            {primaryEvidence.editDistance}-character difference · verify before
            relying on this result
          </p>
        )}
      </div>

      <div className="registry-entry__identity">
        <span className="entry-label">Registration number</span>
        <code>{result.company.companyNumber}</code>
        <span>{result.company.state}</span>
      </div>

      <div className="registry-entry__facts">
        <span className={getStatusClass(result.company.status)}>
          {result.company.status}
        </span>
        <time dateTime={result.company.incorporated}>
          Incorporated {result.company.incorporated}
        </time>
      </div>

      <label
        className={`registry-entry__compare${isSelected ? " registry-entry__compare--selected" : ""}`}
        title={
          !isSelected && !canSelect
            ? "Remove a selected company before adding another"
            : undefined
        }
      >
        <input
          type="checkbox"
          checked={isSelected}
          disabled={!isSelected && !canSelect}
          onChange={onToggleCompare}
          aria-label={`${isSelected ? "Remove" : "Add"} ${result.company.name} to comparison`}
        />
        <span>Compare</span>
      </label>
    </article>
  );
}
