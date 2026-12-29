import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { parseAndValidateCompaniesCsv } from "../data/csvLoader";
import { buildSearchIndex } from "../search/buildIndex";
import { searchCompanies } from "../search/searchCompanies";

function measure(operation: () => unknown, iterations: number): number {
  const samples: number[] = [];

  for (let index = 0; index < iterations; index += 1) {
    const started = performance.now();
    operation();
    samples.push(performance.now() - started);
  }

  samples.sort((left, right) => left - right);
  return samples[Math.floor(samples.length / 2)];
}

function rounded(value: number): number {
  return Number(value.toFixed(4));
}

describe("measured search performance", () => {
  it("records actual local dataset and search timings", () => {
    const csvPath = resolve(process.cwd(), "companies.csv");
    const csvText = readFileSync(csvPath, "utf8");
    const records = parseAndValidateCompaniesCsv(csvText).records;
    const index = buildSearchIndex(records);

    const timings = {
      environment: `${process.platform} ${process.arch}; Node ${process.version}`,
      datasetLoadAndValidationMs: rounded(
        measure(() => {
          const text = readFileSync(csvPath, "utf8");
          parseAndValidateCompaniesCsv(text);
        }, 25),
      ),
      searchIndexConstructionMs: rounded(
        measure(() => buildSearchIndex(records), 50),
      ),
      exactSearchMs: rounded(
        measure(() => searchCompanies(index, "U63241UP2023PTC100000"), 500),
      ),
      fuzzySearchMs: rounded(
        measure(
          () => searchCompanies(index, "Bluepeak Infra Indai Limited"),
          25,
        ),
      ),
      longQueryMs: rounded(
        measure(() => searchCompanies(index, "x".repeat(257)), 500),
      ),
    };

    console.log(`[performance] ${JSON.stringify(timings)}`);

    expect(records).toHaveLength(600);
    expect(searchCompanies(index, "U63241UP2023PTC100000").status).toBe(
      "results",
    );
    expect(searchCompanies(index, "x".repeat(257)).status).toBe("too-long");
  });
});
