import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAndValidateCompaniesCsv } from "../data/csvLoader";
import type { CompanyRecord } from "../data/company.types";
import {
  MAX_COMPARISON_SELECTIONS,
  buildComparisonRows,
  clearComparisonSelection,
  removeComparisonSelection,
  toggleComparisonSelection,
} from "./comparison";

const csv = readFileSync(resolve(process.cwd(), "companies.csv"), "utf8");
const records = parseAndValidateCompaniesCsv(csv).records;

describe("company comparison selection", () => {
  it("selects and deselects records by unique company number", () => {
    const first = records[0];
    const second = records[1];
    const selected = toggleComparisonSelection(
      toggleComparisonSelection([], first),
      second,
    );

    expect(selected.map((company) => company.companyNumber)).toEqual([
      first.companyNumber,
      second.companyNumber,
    ]);
    expect(
      toggleComparisonSelection(selected, first).map(
        (company) => company.companyNumber,
      ),
    ).toEqual([second.companyNumber]);
    expect(removeComparisonSelection(selected, second.companyNumber)).toEqual([
      first,
    ]);
  });

  it("does not allow more than three selected companies", () => {
    const selected = records
      .slice(0, MAX_COMPARISON_SELECTIONS)
      .reduce<CompanyRecord[]>(
        (current, company) => toggleComparisonSelection(current, company),
        [],
      );

    const capped = toggleComparisonSelection(selected, records[3]);

    expect(selected).toHaveLength(MAX_COMPARISON_SELECTIONS);
    expect(capped).toEqual(selected);
  });

  it("clears all selections without changing the underlying records", () => {
    const selected = records.slice(0, 2);

    expect(clearComparisonSelection()).toEqual([]);
    expect(records).toHaveLength(600);
    expect(selected).toHaveLength(2);
  });

  it("keeps selected records when a query or filter hides them", () => {
    const selected = records
      .slice(0, 2)
      .reduce<CompanyRecord[]>(
        (current, company) => toggleComparisonSelection(current, company),
        [],
      );
    const visibleAfterFilter = records.filter(
      (company) => company.companyNumber === records[2].companyNumber,
    );

    expect(visibleAfterFilter).toHaveLength(1);
    expect(selected.map((company) => company.companyNumber)).toEqual(
      records.slice(0, 2).map((company) => company.companyNumber),
    );
  });

  it("builds accurate comparison values and marks differing fields", () => {
    const companies = [records[0], records[3]];
    const rows = buildComparisonRows(companies);
    const byKey = new Map(rows.map((row) => [row.key, row]));

    expect(byKey.get("name")?.values).toEqual(companies.map((c) => c.name));
    expect(byKey.get("companyNumber")?.values).toEqual(
      companies.map((c) => c.companyNumber),
    );
    expect(byKey.get("oldName")?.values).toEqual(
      companies.map((c) => c.oldName ?? "—"),
    );
    expect(byKey.get("state")?.values).toEqual(companies.map((c) => c.state));
    expect(byKey.get("status")?.values).toEqual(companies.map((c) => c.status));
    expect(byKey.get("incorporated")?.values).toEqual(
      companies.map((c) => c.incorporated),
    );
    expect(byKey.get("paidUpCapitalInr")?.values[0]).toContain("₹");
    expect(byKey.get("companyNumber")?.differs).toBe(true);
  });
});
