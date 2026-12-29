import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAndValidateCompaniesCsv } from "../data/csvLoader";
import { buildSearchIndex } from "./buildIndex";
import { searchCompanies } from "./searchCompanies";

const csv = readFileSync(resolve(process.cwd(), "companies.csv"), "utf8");
const records = parseAndValidateCompaniesCsv(csv).records;
const index = buildSearchIndex(records);

describe("company search engine", () => {
  it("protects exact company-number matches", () => {
    const response = searchCompanies(index, "U63241UP2023PTC100000");

    expect(response.status).toBe("results");
    expect(response.results[0].company.name).toBe(
      "Chandika Textiles Private Limited",
    );
    expect(response.results[0].evidence[0].kind).toBe("exact");
  });

  it("finds previous company names with a distinct match field", () => {
    const response = searchCompanies(index, "Everline Foods Pvt Ltd");

    expect(response.results).toHaveLength(1);
    expect(response.results[0].company.name).toBe(
      "Quillon Agro India Private Limited",
    );
    expect(response.results[0].evidence[0].field).toBe("previousName");
  });

  it("keeps identical current names as separate companies", () => {
    const response = searchCompanies(index, "Kaveriya Trading");

    expect(response.results).toHaveLength(6);
    expect(
      new Set(response.results.map((result) => result.company.companyNumber))
        .size,
    ).toBe(6);
  });

  it("keeps current-name and previous-name overlap records discoverable", () => {
    const response = searchCompanies(
      index,
      "Indrayani Healthcare Private Limited",
    );
    const currentMatches = response.results.filter((result) =>
      result.evidence.some((evidence) => evidence.field === "currentName"),
    );
    const previousMatches = response.results.filter((result) =>
      result.evidence.some((evidence) => evidence.field === "previousName"),
    );

    expect(response.results).toHaveLength(4);
    expect(currentMatches).toHaveLength(2);
    expect(previousMatches).toHaveLength(2);
  });

  it("handles a controlled name transposition without calling it exact", () => {
    const response = searchCompanies(index, "Bluepeak Infra Indai Limited");

    expect(response.results[0].company.name).toBe(
      "Bluepeak Infra India Limited",
    );
    expect(response.results[0].evidence[0].kind).toBe("fuzzy");
    expect(response.results[0].approximate).toBe(false);
  });

  it("labels a controlled identifier typo as approximate", () => {
    const response = searchCompanies(index, "U63241UP2023PTC10000O");

    expect(response.results[0].company.companyNumber).toBe(
      "U63241UP2023PTC100000",
    );
    expect(response.results[0].evidence[0].kind).toBe("approximateIdentifier");
    expect(response.results[0].approximate).toBe(true);
  });

  it("returns a safe state for overlong input", () => {
    const response = searchCompanies(index, "x".repeat(257));

    expect(response.status).toBe("too-long");
    expect(response.results).toEqual([]);
  });

  it("applies state and status filters after matching", () => {
    const response = searchCompanies(index, "Kaveriya Trading", {
      state: "Uttar Pradesh",
      status: "Active",
    });

    expect(response.results).toHaveLength(1);
    expect(response.results[0].company.companyNumber).toBe(
      "U36548UP1993PTC155348",
    );
  });
});
