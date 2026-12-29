import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCompanies, parseAndValidateCompaniesCsv } from "./csvLoader";

const officialCsv = readFileSync(
  resolve(process.cwd(), "companies.csv"),
  "utf8",
);
const servedCsv = readFileSync(
  resolve(process.cwd(), "public/data/companies.csv"),
  "utf8",
);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("official company dataset foundation", () => {
  it("loads the actual 600-record CSV without validation issues", () => {
    const result = parseAndValidateCompaniesCsv(officialCsv);

    expect(result.issues).toEqual([]);
    expect(result.records).toHaveLength(600);
  });

  it("keeps company numbers unique", () => {
    const result = parseAndValidateCompaniesCsv(officialCsv);
    const companyNumbers = result.records.map((record) => record.companyNumber);

    expect(new Set(companyNumbers).size).toBe(companyNumbers.length);
  });

  it("loads the exact browser-served CSV through the data loader", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(servedCsv, {
          status: 200,
          headers: { "Content-Type": "text/csv" },
        }),
      ),
    );

    await expect(loadCompanies("/data/companies.csv")).resolves.toHaveLength(
      600,
    );
  });

  it("represents blank previous names as null", () => {
    const result = parseAndValidateCompaniesCsv(officialCsv);

    expect(result.records[0].oldName).toBeNull();
    expect(result.records[3].oldName).toBe("Everline Foods Pvt Ltd");
  });
});
