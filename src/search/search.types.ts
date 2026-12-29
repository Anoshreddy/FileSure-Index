import type { CompanyRecord } from "../data/company.types";

export type MatchField = "companyNumber" | "currentName" | "previousName";

export type MatchKind =
  "exact" | "prefix" | "token" | "fuzzy" | "approximateIdentifier";

export interface MatchEvidence {
  field: MatchField;
  kind: MatchKind;
  matchedValue: string;
  queryPart?: string;
  editDistance?: number;
  label: string;
}

export interface SearchResult {
  company: CompanyRecord;
  tier: number;
  score: number;
  evidence: MatchEvidence[];
  approximate: boolean;
}

export interface SearchFilters {
  state: string;
  status: string;
}

export type SearchResponseStatus =
  "empty" | "too-long" | "results" | "no-results";

export interface SearchResponse {
  status: SearchResponseStatus;
  query: string;
  normalizedQuery: string;
  results: SearchResult[];
  totalBeforeFilters: number;
}
