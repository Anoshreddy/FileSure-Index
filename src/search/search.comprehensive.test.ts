import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAndValidateCompaniesCsv } from "../data/csvLoader";
import { buildSearchIndex } from "./buildIndex";
import { searchCompanies } from "./searchCompanies";

const csv = readFileSync(resolve(process.cwd(), "companies.csv"), "utf8");
const records = parseAndValidateCompaniesCsv(csv).records;
const index = buildSearchIndex(records);

describe("CSV-backed search verification matrix", () => {
  it("finds exact, partial and case-insensitive current-name searches", () => {
    const exact = searchCompanies(index, "Bluepeak Infra India Limited");
    const partial = searchCompanies(index, "Kaveriya");
    const caseInsensitive = searchCompanies(
      index,
      "bluepeak infra india limited",
    );

    expect(exact.results[0].company.name).toBe("Bluepeak Infra India Limited");
    expect(exact.results[0].evidence[0].kind).toBe("exact");
    expect(partial.results.length).toBeGreaterThan(1);
    expect(
      partial.results.every((result) =>
        result.evidence.some((evidence) =>
          evidence.matchedValue.includes("Kaveriya"),
        ),
      ),
    ).toBe(true);
    expect(caseInsensitive.results[0].company.companyNumber).toBe(
      exact.results[0].company.companyNumber,
    );
  });

  it("supports previous names, exact numbers and safe partial number prefixes", () => {
    const previous = searchCompanies(index, "Everline Foods Pvt Ltd");
    const exactNumber = searchCompanies(index, "U63241UP2023PTC100000");
    const partialNumber = searchCompanies(index, "U63241UP2023");

    expect(previous.results[0].evidence[0].field).toBe("previousName");
    expect(exactNumber.results[0].company.name).toBe(
      "Chandika Textiles Private Limited",
    );
    expect(exactNumber.results[0].evidence[0].kind).toBe("exact");
    expect(partialNumber.results[0].company.companyNumber).toBe(
      "U63241UP2023PTC100000",
    );
    expect(partialNumber.results[0].evidence[0].label).toBe(
      "Partial company number",
    );
  });

  it("handles missing, additional and transposed characters as non-exact matches", () => {
    const typoQueries = [
      "Bluepeak Infra Inda Limited",
      "Bluepeak Infra Indias Limited",
      "Bluepeak Infra Indai Limited",
    ];

    for (const query of typoQueries) {
      const response = searchCompanies(index, query);

      expect(response.results[0].company.name).toBe(
        "Bluepeak Infra India Limited",
      );
      expect(response.results[0].evidence[0].kind).toBe("fuzzy");
      expect(response.results[0].evidence[0].kind).not.toBe("exact");
    }
  });

  it("normalizes extra punctuation, spaces and legal suffix variants", () => {
    const response = searchCompanies(index, "  Bluepeak, Infra India (LTD)  ");

    expect(response.results[0].company.name).toBe(
      "Bluepeak Infra India Limited",
    );
    expect(response.results[0].evidence[0].kind).toBe("exact");
  });

  it("keeps identical and nearly identical names separate and exact matches first", () => {
    const identical = searchCompanies(index, "Kaveriya Trading");
    const exact = searchCompanies(index, "Kaveriya Trading Private Limited");

    expect(
      new Set(identical.results.map((result) => result.company.companyNumber))
        .size,
    ).toBe(identical.results.length);
    expect(
      identical.results.some((result) => result.company.name.includes("India")),
    ).toBe(true);
    expect(
      exact.results.every((result) => result.evidence[0].kind === "exact"),
    ).toBe(true);
  });

  it("keeps current-name and previous-name overlap records discoverable", () => {
    const response = searchCompanies(
      index,
      "Indrayani Healthcare Private Limited",
    );

    expect(response.results).toHaveLength(4);
    expect(
      response.results.filter((result) =>
        result.evidence.some((evidence) => evidence.field === "currentName"),
      ),
    ).toHaveLength(2);
    expect(
      response.results.filter((result) =>
        result.evidence.some((evidence) => evidence.field === "previousName"),
      ),
    ).toHaveLength(2);
  });

  it("applies state, status, combined and cleared filters accurately", () => {
    const query = "Kaveriya Trading";
    const stateOnly = searchCompanies(index, query, {
      state: "Uttar Pradesh",
      status: "",
    });
    const statusOnly = searchCompanies(index, query, {
      state: "",
      status: "Active",
    });
    const combined = searchCompanies(index, query, {
      state: "Uttar Pradesh",
      status: "Active",
    });
    const zero = searchCompanies(index, query, {
      state: "Uttar Pradesh",
      status: "Strike Off",
    });
    const cleared = searchCompanies(index, query);

    expect(stateOnly.results).toHaveLength(1);
    expect(stateOnly.results[0].company.state).toBe("Uttar Pradesh");
    expect(
      statusOnly.results.every((result) => result.company.status === "Active"),
    ).toBe(true);
    expect(combined.results).toHaveLength(1);
    expect(combined.results[0].company.companyNumber).toBe(
      "U36548UP1993PTC155348",
    );
    expect(zero.status).toBe("no-results");
    expect(zero.totalBeforeFilters).toBeGreaterThan(0);
    expect(cleared.results).toHaveLength(6);
  });

  it("supports filter-only searches without a company query", () => {
    const filtered = searchCompanies(index, "", {
      state: "Uttar Pradesh",
      status: "Active",
    });
    const cleared = searchCompanies(index, "", { state: "", status: "" });

    expect(filtered.status).toBe("results");
    expect(filtered.results.length).toBeGreaterThan(0);
    expect(
      filtered.results.every(
        (result) =>
          result.company.state === "Uttar Pradesh" &&
          result.company.status === "Active" &&
          result.evidence.length === 0,
      ),
    ).toBe(true);
    expect(filtered.totalBeforeFilters).toBe(records.length);
    expect(cleared.status).toBe("empty");
    expect(cleared.results).toEqual([]);
  });

  it("handles empty, whitespace, single-character, invalid, random and long inputs safely", () => {
    expect(searchCompanies(index, "").status).toBe("empty");
    expect(searchCompanies(index, "   ").status).toBe("empty");
    expect(searchCompanies(index, "x").status).toBe("no-results");
    expect(searchCompanies(index, "U99999ZZ9999PTC999999").status).toBe(
      "no-results",
    );
    expect(searchCompanies(index, "not a company in this dataset").status).toBe(
      "no-results",
    );
    expect(searchCompanies(index, "x".repeat(257)).status).toBe("too-long");
  });

  it("does not retain state between rapid query and clear operations", () => {
    const partial = searchCompanies(index, "Kaveriya");
    const exact = searchCompanies(index, "Bluepeak Infra India Limited");
    const cleared = searchCompanies(index, "");

    expect(partial.results.length).toBeGreaterThan(1);
    expect(exact.results).toHaveLength(1);
    expect(cleared.results).toEqual([]);
  });
});
