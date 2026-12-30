import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { parseAndValidateCompaniesCsv } from "../data/csvLoader";
import { buildSearchIndex } from "../search/buildIndex";
import { searchCompanies } from "../search/searchCompanies";
import { CompanyResultRow } from "./CompanyResultRow";

const csv = readFileSync(resolve(process.cwd(), "companies.csv"), "utf8");
const records = parseAndValidateCompaniesCsv(csv).records;
const index = buildSearchIndex(records);

function renderResult(query: string) {
  const result = searchCompanies(index, query).results[0];
  if (!result) throw new Error(`No result for ${query}`);

  return render(
    <CompanyResultRow
      result={result}
      index={0}
      isSelected={false}
      canSelect
      onToggleCompare={vi.fn()}
    />,
  );
}

function renderFilterResult() {
  const result = searchCompanies(index, "", {
    state: "Uttar Pradesh",
    status: "Active",
  }).results[0];
  if (!result) throw new Error("No filter-only result");

  return render(
    <CompanyResultRow
      result={result}
      index={0}
      isSelected={false}
      canSelect
      onToggleCompare={vi.fn()}
    />,
  );
}

describe("CompanyResultRow match indicators", () => {
  it("labels an exact registration-number result as a company number match", () => {
    renderResult("U63241UP2023PTC100000");

    expect(screen.getByText("Company number match")).toBeInTheDocument();
    expect(screen.queryByText("Current name match")).not.toBeInTheDocument();
  });

  it("distinguishes a fuzzy name result from an exact name result", () => {
    renderResult("Bluepeak Infra Indai Limited");

    expect(screen.getByText("Possible name match")).toBeInTheDocument();
    expect(screen.queryByText("Current name match")).not.toBeInTheDocument();
  });

  it("labels a filter-only result without inventing a name match", () => {
    renderFilterResult();

    expect(screen.getByText("Filtered result")).toBeInTheDocument();
    expect(screen.queryByText("Current name match")).not.toBeInTheDocument();
  });
});
