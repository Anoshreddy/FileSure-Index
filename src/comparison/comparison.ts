import type { CompanyRecord } from "../data/company.types";

export const MAX_COMPARISON_SELECTIONS = 3;

export type ComparisonFieldKey =
  | "name"
  | "companyNumber"
  | "oldName"
  | "state"
  | "status"
  | "incorporated"
  | "paidUpCapitalInr";

export interface ComparisonRow {
  key: ComparisonFieldKey;
  label: string;
  values: string[];
  differs: boolean;
}

function formatPaidUpCapital(value: number): string {
  return `₹${new Intl.NumberFormat("en-IN").format(value)}`;
}

const COMPARISON_FIELDS: ReadonlyArray<{
  key: ComparisonFieldKey;
  label: string;
  value: (company: CompanyRecord) => string;
}> = [
  {
    key: "name",
    label: "Registered company name",
    value: (company) => company.name,
  },
  {
    key: "companyNumber",
    label: "Company number",
    value: (company) => company.companyNumber,
  },
  {
    key: "oldName",
    label: "Previous company name",
    value: (company) => company.oldName ?? "—",
  },
  {
    key: "state",
    label: "Registered state",
    value: (company) => company.state,
  },
  {
    key: "status",
    label: "Company status",
    value: (company) => company.status,
  },
  {
    key: "incorporated",
    label: "Incorporation date",
    value: (company) => company.incorporated,
  },
  {
    key: "paidUpCapitalInr",
    label: "Paid-up capital",
    value: (company) => formatPaidUpCapital(company.paidUpCapitalInr),
  },
];

export function toggleComparisonSelection(
  selected: CompanyRecord[],
  company: CompanyRecord,
): CompanyRecord[] {
  const existingIndex = selected.findIndex(
    (item) => item.companyNumber === company.companyNumber,
  );

  if (existingIndex >= 0) {
    return selected.filter(
      (item) => item.companyNumber !== company.companyNumber,
    );
  }

  if (selected.length >= MAX_COMPARISON_SELECTIONS) {
    return selected;
  }

  return [...selected, company];
}

export function removeComparisonSelection(
  selected: CompanyRecord[],
  companyNumber: string,
): CompanyRecord[] {
  return selected.filter((company) => company.companyNumber !== companyNumber);
}

export function clearComparisonSelection(): CompanyRecord[] {
  return [];
}

export function buildComparisonRows(
  companies: CompanyRecord[],
): ComparisonRow[] {
  return COMPARISON_FIELDS.map(({ key, label, value }) => {
    const values = companies.map(value);

    return {
      key,
      label,
      values,
      differs: new Set(values).size > 1,
    };
  });
}
