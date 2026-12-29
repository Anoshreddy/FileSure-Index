import {
  COMPANY_STATUSES,
  type CompanyRecord,
  type CompanyStatus,
  type DatasetValidationIssue,
  type DatasetValidationResult,
} from "./company.types";

const EXPECTED_HEADERS = [
  "company_number",
  "name",
  "old_name",
  "state",
  "incorporated",
  "status",
  "paid_up_capital_inr",
] as const;

const COMPANY_NUMBER_PATTERN = /^U\d{5}[A-Z]{2}\d{4}(PTC|PLC)\d{6}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class DatasetValidationError extends Error {
  constructor(public readonly issues: DatasetValidationIssue[]) {
    super(`Dataset validation failed with ${issues.length} issue(s).`);
    this.name = "DatasetValidationError";
  }
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < csvText.length; index += 1) {
    const character = csvText[index];
    const nextCharacter = csvText[index + 1];

    if (inQuotes) {
      if (character === '"' && nextCharacter === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        inQuotes = false;
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"' && field.length === 0) {
      inQuotes = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (inQuotes) {
    throw new Error("CSV contains an unterminated quoted field.");
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ""));
    rows.push(row);
  }

  return rows.filter((currentRow) =>
    currentRow.some((currentField) => currentField.length > 0),
  );
}

function isValidIsoDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isCompanyStatus(value: string): value is CompanyStatus {
  return COMPANY_STATUSES.some((status) => status === value);
}

function addIssue(
  issues: DatasetValidationIssue[],
  row: number,
  message: string,
): void {
  issues.push({ row, message });
}

export function parseAndValidateCompaniesCsv(
  csvText: string,
): DatasetValidationResult {
  const rows = parseCsvRows(csvText);
  const issues: DatasetValidationIssue[] = [];

  if (rows.length === 0) {
    return { records: [], issues: [{ row: 1, message: "CSV is empty." }] };
  }

  const headers = rows[0];
  const headersMatch =
    headers.length === EXPECTED_HEADERS.length &&
    headers.every((header, index) => header === EXPECTED_HEADERS[index]);

  if (!headersMatch) {
    addIssue(
      issues,
      1,
      `Expected headers ${EXPECTED_HEADERS.join(", ")}, received ${headers.join(", ")}.`,
    );
  }

  const records: CompanyRecord[] = [];
  const companyNumbers = new Set<string>();

  rows.slice(1).forEach((values, rowIndex) => {
    const row = rowIndex + 2;

    if (values.length !== EXPECTED_HEADERS.length) {
      addIssue(
        issues,
        row,
        `Expected ${EXPECTED_HEADERS.length} fields, received ${values.length}.`,
      );
      return;
    }

    const [
      companyNumber,
      name,
      oldName,
      state,
      incorporated,
      status,
      paidUpCapital,
    ] = values;

    if (!companyNumber || !COMPANY_NUMBER_PATTERN.test(companyNumber)) {
      addIssue(
        issues,
        row,
        "Company number is missing or has an invalid format.",
      );
    } else if (companyNumbers.has(companyNumber)) {
      addIssue(issues, row, `Duplicate company number: ${companyNumber}.`);
    } else {
      companyNumbers.add(companyNumber);
    }

    if (!name.trim()) addIssue(issues, row, "Company name is required.");
    if (!state.trim()) addIssue(issues, row, "State is required.");
    if (!isValidIsoDate(incorporated)) {
      addIssue(issues, row, "Incorporated must be a valid YYYY-MM-DD date.");
    }
    if (!isCompanyStatus(status)) {
      addIssue(issues, row, `Unknown company status: ${status}.`);
    }
    if (!/^\d+$/.test(paidUpCapital)) {
      addIssue(issues, row, "Paid-up capital must be an integer string.");
    }

    if (
      companyNumber &&
      COMPANY_NUMBER_PATTERN.test(companyNumber) &&
      name.trim() &&
      state.trim() &&
      isValidIsoDate(incorporated) &&
      isCompanyStatus(status) &&
      /^\d+$/.test(paidUpCapital)
    ) {
      records.push({
        companyNumber,
        name,
        oldName: oldName.trim() ? oldName : null,
        state,
        incorporated,
        status,
        paidUpCapitalInr: Number(paidUpCapital),
      });
    }
  });

  return { records, issues };
}

export async function loadCompanies(
  url = "/data/companies.csv",
): Promise<CompanyRecord[]> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Unable to load company dataset: HTTP ${response.status}.`);
  }

  const csvText = await response.text();
  const result = parseAndValidateCompaniesCsv(csvText);

  if (result.issues.length > 0) {
    throw new DatasetValidationError(result.issues);
  }

  return result.records;
}
