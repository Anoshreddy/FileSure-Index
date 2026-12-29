import type { CompanyRecord } from "../data/company.types";
import { normalizeCompanyNumber, normalizeName, tokenize } from "./normalize";

export interface IndexedCompany {
  record: CompanyRecord;
  companyNumberNormalized: string;
  currentNameNormalized: string;
  previousNameNormalized: string | null;
  currentTokens: string[];
  previousTokens: string[];
}

export interface SearchIndex {
  records: IndexedCompany[];
  byCompanyNumber: Map<string, IndexedCompany>;
  byCurrentName: Map<string, IndexedCompany[]>;
  byPreviousName: Map<string, IndexedCompany[]>;
  postings: Map<string, Set<string>>;
  idf: Map<string, number>;
}

function addToMap(
  map: Map<string, IndexedCompany[]>,
  key: string,
  company: IndexedCompany,
): void {
  const current = map.get(key) ?? [];
  current.push(company);
  map.set(key, current);
}

export function buildSearchIndex(records: CompanyRecord[]): SearchIndex {
  const indexedRecords = records.map<IndexedCompany>((record) => ({
    record,
    companyNumberNormalized: normalizeCompanyNumber(record.companyNumber),
    currentNameNormalized: normalizeName(record.name),
    previousNameNormalized: record.oldName
      ? normalizeName(record.oldName)
      : null,
    currentTokens: tokenize(record.name),
    previousTokens: record.oldName ? tokenize(record.oldName) : [],
  }));

  const byCompanyNumber = new Map<string, IndexedCompany>();
  const byCurrentName = new Map<string, IndexedCompany[]>();
  const byPreviousName = new Map<string, IndexedCompany[]>();
  const postings = new Map<string, Set<string>>();

  for (const company of indexedRecords) {
    byCompanyNumber.set(company.companyNumberNormalized, company);
    addToMap(byCurrentName, company.currentNameNormalized, company);

    if (company.previousNameNormalized) {
      addToMap(byPreviousName, company.previousNameNormalized, company);
    }

    const allTokens = new Set([
      ...company.currentTokens,
      ...company.previousTokens,
    ]);
    for (const token of allTokens) {
      const companies = postings.get(token) ?? new Set<string>();
      companies.add(company.companyNumberNormalized);
      postings.set(token, companies);
    }
  }

  const idf = new Map<string, number>();
  for (const [token, companyNumbers] of postings) {
    idf.set(
      token,
      Math.log((indexedRecords.length + 1) / (companyNumbers.size + 1)) + 1,
    );
  }

  return {
    records: indexedRecords,
    byCompanyNumber,
    byCurrentName,
    byPreviousName,
    postings,
    idf,
  };
}
