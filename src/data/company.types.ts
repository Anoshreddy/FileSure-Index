export const COMPANY_STATUSES = [
  "Active",
  "Amalgamated",
  "Strike Off",
  "Under Liquidation",
] as const;

export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export interface CompanyRecord {
  companyNumber: string;
  name: string;
  oldName: string | null;
  state: string;
  incorporated: string;
  status: CompanyStatus;
  paidUpCapitalInr: number;
}

export interface DatasetValidationIssue {
  row: number;
  message: string;
}

export interface DatasetValidationResult {
  records: CompanyRecord[];
  issues: DatasetValidationIssue[];
}
