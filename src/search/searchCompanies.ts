import type { CompanyStatus } from "../data/company.types";
import type { IndexedCompany, SearchIndex } from "./buildIndex";
import { damerauLevenshtein } from "./editDistance";
import {
  isIdentifierLike,
  normalizeCompanyNumber,
  normalizeName,
  tokenize,
} from "./normalize";
import type {
  MatchEvidence,
  SearchFilters,
  SearchResponse,
  SearchResult,
} from "./search.types";

export const MAX_QUERY_LENGTH = 256;

interface Candidate {
  company: IndexedCompany;
  tier: number;
  score: number;
  evidence: MatchEvidence[];
  approximate: boolean;
}

interface FieldMatch {
  kind: MatchEvidence["kind"];
  tier: number;
  score: number;
  matchedValue: string;
  editDistance?: number;
}

function fieldLabel(field: "currentName" | "previousName"): string {
  return field === "currentName" ? "Current name" : "Previous name";
}

function addCandidate(
  candidates: Map<string, Candidate>,
  company: IndexedCompany,
  evidence: MatchEvidence,
  tier: number,
  score: number,
  approximate = false,
): void {
  const key = company.companyNumberNormalized;
  const existing = candidates.get(key);

  if (!existing) {
    candidates.set(key, {
      company,
      tier,
      score,
      evidence: [evidence],
      approximate,
    });
    return;
  }

  const isDuplicateEvidence = existing.evidence.some(
    (item) =>
      item.field === evidence.field &&
      item.kind === evidence.kind &&
      item.label === evidence.label,
  );

  if (!isDuplicateEvidence) existing.evidence.push(evidence);
  existing.tier = Math.min(existing.tier, tier);
  existing.score = Math.max(existing.score, score);
  existing.approximate = existing.approximate || approximate;
}

function identifierFrameMatches(left: string, right: string): boolean {
  return (
    left.length === 21 &&
    right.length === 21 &&
    left[0] === right[0] &&
    left.slice(6, 8) === right.slice(6, 8) &&
    left.slice(8, 12) === right.slice(8, 12) &&
    left.slice(12, 15) === right.slice(12, 15)
  );
}

function getIdentifierDistance(left: string, right: string): number {
  if (!identifierFrameMatches(left, right)) return Number.POSITIVE_INFINITY;
  return damerauLevenshtein(left, right, 1);
}

function makeEvidence(
  field: MatchEvidence["field"],
  kind: MatchEvidence["kind"],
  matchedValue: string,
  queryPart: string,
  editDistance?: number,
): MatchEvidence {
  const label =
    field === "companyNumber"
      ? kind === "exact"
        ? "Exact company number"
        : kind === "prefix"
          ? "Partial company number"
          : "Possible company number"
      : `${kind === "exact" ? "Exact" : kind === "fuzzy" ? "Possible" : "Partial"} ${fieldLabel(field).toLowerCase()}`;

  return {
    field,
    kind,
    matchedValue,
    queryPart,
    editDistance,
    label,
  };
}

function bestFuzzyToken(
  queryToken: string,
  fieldTokens: string[],
  index: SearchIndex,
): { token: string; distance: number } | null {
  if (queryToken.length < 4) return null;

  const documentFrequency = index.postings.get(queryToken)?.size ?? 0;
  if (
    documentFrequency > index.records.length * 0.75 &&
    queryToken.length < 8
  ) {
    return null;
  }

  const maximumDistance = queryToken.length >= 8 ? 2 : 1;
  let best: { token: string; distance: number } | null = null;

  for (const fieldToken of fieldTokens) {
    if (fieldToken === queryToken || fieldToken.startsWith(queryToken))
      continue;
    const distance = damerauLevenshtein(
      queryToken,
      fieldToken,
      maximumDistance,
    );
    if (distance <= maximumDistance && (!best || distance < best.distance)) {
      best = { token: fieldToken, distance };
    }
  }

  return best;
}

function evaluateNameField(
  company: IndexedCompany,
  field: "currentName" | "previousName",
  normalizedQuery: string,
  queryTokens: string[],
  index: SearchIndex,
): FieldMatch | null {
  const value =
    field === "currentName"
      ? company.currentNameNormalized
      : company.previousNameNormalized;
  const tokens =
    field === "currentName" ? company.currentTokens : company.previousTokens;
  if (!value) return null;

  const fieldBaseTier = field === "currentName" ? 0 : 10;
  const originalValue =
    field === "currentName"
      ? company.record.name
      : (company.record.oldName ?? "");

  if (value === normalizedQuery) {
    return {
      kind: "exact",
      tier: 10 + fieldBaseTier,
      score: 100,
      matchedValue: originalValue,
    };
  }

  if (value.startsWith(normalizedQuery)) {
    return {
      kind: "prefix",
      tier: 30 + fieldBaseTier,
      score: 76,
      matchedValue: originalValue,
    };
  }

  const tokenMatches = queryTokens.map((queryToken) => {
    const exact = tokens.find((token) => token === queryToken);
    if (exact) return { type: "exact" as const, token: exact, distance: 0 };

    const prefix = tokens.find((token) => token.startsWith(queryToken));
    if (prefix) return { type: "prefix" as const, token: prefix, distance: 0 };

    return null;
  });

  const matchedTokens = tokenMatches.filter(Boolean);
  if (matchedTokens.length === queryTokens.length) {
    const idfScore = queryTokens.reduce(
      (total, token) => total + (index.idf.get(token) ?? 1),
      0,
    );
    const lengthPenalty = Math.abs(tokens.length - queryTokens.length) * 5;
    return {
      kind: "token",
      tier: 50 + fieldBaseTier,
      score: 45 + idfScore * 4 - lengthPenalty,
      matchedValue: originalValue,
    };
  }

  if (normalizedQuery.length > 64 || queryTokens.length > 6) return null;

  const fuzzyMatches = queryTokens.map((queryToken, tokenIndex) => {
    const deterministicMatch = tokenMatches[tokenIndex];
    if (deterministicMatch) return deterministicMatch;
    return bestFuzzyToken(queryToken, tokens, index);
  });

  if (fuzzyMatches.every(Boolean)) {
    const fuzzyDistance = fuzzyMatches.reduce(
      (total, match) => total + (match?.distance ?? 0),
      0,
    );
    const lengthPenalty = Math.abs(tokens.length - queryTokens.length) * 5;
    return {
      kind: "fuzzy",
      tier: 60 + fieldBaseTier,
      score: 28 + queryTokens.length * 6 - fuzzyDistance * 8 - lengthPenalty,
      matchedValue: originalValue,
      editDistance: fuzzyDistance,
    };
  }

  return null;
}

function applyFilters(candidate: Candidate, filters: SearchFilters): boolean {
  const { record } = candidate.company;
  return matchesFilters(record, filters);
}

function matchesFilters(
  record: { state: string; status: string },
  filters: SearchFilters,
): boolean {
  return (
    (!filters.state || record.state === filters.state) &&
    (!filters.status || record.status === (filters.status as CompanyStatus))
  );
}

export function searchCompanies(
  index: SearchIndex,
  query: string,
  filters: SearchFilters = { state: "", status: "" },
): SearchResponse {
  if (query.length > MAX_QUERY_LENGTH) {
    return {
      status: "too-long",
      query,
      normalizedQuery: "",
      results: [],
      totalBeforeFilters: 0,
    };
  }

  if (!query.trim()) {
    const hasFilters = Boolean(filters.state || filters.status);
    if (!hasFilters) {
      return {
        status: "empty",
        query,
        normalizedQuery: "",
        results: [],
        totalBeforeFilters: 0,
      };
    }

    const filteredResults = index.records
      .filter((company) => matchesFilters(company.record, filters))
      .sort((left, right) =>
        left.record.companyNumber.localeCompare(right.record.companyNumber),
      )
      .map<SearchResult>((company) => ({
        company: company.record,
        tier: 100,
        score: 0,
        evidence: [],
        approximate: false,
      }));

    return {
      status: filteredResults.length > 0 ? "results" : "no-results",
      query,
      normalizedQuery: "",
      results: filteredResults,
      totalBeforeFilters: index.records.length,
    };
  }

  const normalizedNumber = normalizeCompanyNumber(query);
  const normalizedQuery = normalizeName(query);
  const queryTokens = tokenize(query);
  const identifierQuery = isIdentifierLike(query);
  const candidates = new Map<string, Candidate>();

  if (identifierQuery) {
    const exact = index.byCompanyNumber.get(normalizedNumber);
    if (exact) {
      addCandidate(
        candidates,
        exact,
        makeEvidence(
          "companyNumber",
          "exact",
          exact.record.companyNumber,
          query,
        ),
        0,
        200,
      );
    } else if (normalizedNumber.length >= 8 && normalizedNumber.length < 21) {
      for (const company of index.records) {
        if (company.companyNumberNormalized.startsWith(normalizedNumber)) {
          addCandidate(
            candidates,
            company,
            makeEvidence(
              "companyNumber",
              "prefix",
              company.record.companyNumber,
              query,
            ),
            25,
            80 + normalizedNumber.length,
          );
        }
      }
    } else if (normalizedNumber.length === 21) {
      for (const company of index.records) {
        const distance = getIdentifierDistance(
          normalizedNumber,
          company.companyNumberNormalized,
        );
        if (distance <= 1) {
          addCandidate(
            candidates,
            company,
            makeEvidence(
              "companyNumber",
              "approximateIdentifier",
              company.record.companyNumber,
              query,
              distance,
            ),
            90,
            16 - distance * 4,
            true,
          );
        }
      }
    }
  } else {
    const exactCurrent = index.byCurrentName.get(normalizedQuery) ?? [];
    const exactPrevious = index.byPreviousName.get(normalizedQuery) ?? [];

    for (const company of exactCurrent) {
      addCandidate(
        candidates,
        company,
        makeEvidence("currentName", "exact", company.record.name, query),
        10,
        160,
      );
    }

    for (const company of exactPrevious) {
      addCandidate(
        candidates,
        company,
        makeEvidence(
          "previousName",
          "exact",
          company.record.oldName ?? "",
          query,
        ),
        20,
        150,
      );
    }

    const hasExactNameMatches =
      exactCurrent.length > 0 || exactPrevious.length > 0;

    if (!hasExactNameMatches) {
      for (const company of index.records) {
        for (const field of ["currentName", "previousName"] as const) {
          const match = evaluateNameField(
            company,
            field,
            normalizedQuery,
            queryTokens,
            index,
          );

          if (!match || match.kind === "exact") continue;

          addCandidate(
            candidates,
            company,
            makeEvidence(
              field,
              match.kind,
              match.matchedValue,
              query,
              match.editDistance,
            ),
            match.tier,
            match.score,
          );
        }
      }
    }
  }

  const allResults = [...candidates.values()];
  const filteredResults = allResults
    .filter((candidate) => applyFilters(candidate, filters))
    .sort((left, right) => {
      if (left.tier !== right.tier) return left.tier - right.tier;
      if (left.score !== right.score) return right.score - left.score;
      return left.company.record.companyNumber.localeCompare(
        right.company.record.companyNumber,
      );
    })
    .map<SearchResult>((candidate) => ({
      company: candidate.company.record,
      tier: candidate.tier,
      score: candidate.score,
      evidence: candidate.evidence,
      approximate: candidate.approximate,
    }));

  return {
    status: filteredResults.length > 0 ? "results" : "no-results",
    query,
    normalizedQuery,
    results: filteredResults,
    totalBeforeFilters: allResults.length,
  };
}
