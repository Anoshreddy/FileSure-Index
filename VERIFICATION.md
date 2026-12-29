# FileSure Company Search — Verification Report

Status: **PASS for the requested final verification scope**

The visual direction was frozen before this pass. Verification covered the existing search engine, filters, company comparison feature, final responsive presentation, accessibility behavior, and production build. No new product feature or visual redesign was introduced during verification.

## Environment and method

- OS/runtime: Windows `win32 x64`, Node `v22.21.0`
- Test runner: Vitest `5.1.2`
- Build tool: Vite `8.4.6`
- Browser review: Headless Chrome `159.0.8154.113`
- Dataset: the repository's original `companies.csv`, validated as 600 records
- Browser checks used exact CSS viewport overrides. Search, filtering, comparison, and focus behavior were inspected in a real browser against a local Vite server.
- Performance timings below are local measurements, not production-network measurements.

## Automated command results

| Command                          | Result                                                      |
| -------------------------------- | ----------------------------------------------------------- |
| `npm run test -- --silent=false` | PASS — 6 test files, 29 tests, 0 failures                   |
| `npm run lint`                   | PASS — ESLint completed with no output                      |
| `npm run format:check`           | PASS — all files matched Prettier                           |
| `npm run build`                  | PASS — TypeScript check and Vite production build completed |

The final test run reported:

```text
Test Files  6 passed (6)
Tests       29 passed (29)
Duration    9.97s
```

The production build reported:

```text
31 modules transformed
dist/index.html                   0.54 kB │ gzip:  0.33 kB
dist/assets/index-DLGwUfFq.css   25.62 kB │ gzip:  5.52 kB
dist/assets/index-D6ATkpXn.js   243.70 kB │ gzip: 76.08 kB
built in 425ms
```

## Requirement coverage

### Search functionality

The CSV-backed search matrix is in `src/search/search.comprehensive.test.ts`. It uses actual records from the supplied CSV rather than mocks.

| Requirement                                      | Actual verification                                                                                                                    | Result |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Exact company names                              | `Bluepeak Infra India Limited` returns the exact record with exact evidence                                                            | PASS   |
| Partial names                                    | `Kaveriya` returns multiple separate records                                                                                           | PASS   |
| Previous names                                   | `Everline Foods Pvt Ltd` matches the `previousName` field and labels the result as a previous-name match                               | PASS   |
| Exact registration numbers                       | `U63241UP2023PTC100000` returns `Chandika Textiles Private Limited` with exact identifier evidence                                     | PASS   |
| Partial registration numbers                     | `U63241UP2023` returns the safe prefix match as `Partial company number`                                                               | PASS   |
| Missing, additional, and transposed characters   | `Bluepeak Infra Inda Limited`, `Bluepeak Infra Indias Limited`, and `Bluepeak Infra Indai Limited` resolve as fuzzy, non-exact matches | PASS   |
| Case-insensitive input                           | Lowercase `bluepeak infra india limited` resolves to the same company number as the exact query                                        | PASS   |
| Extra spaces, punctuation, and suffix variations | `Bluepeak, Infra India (LTD)` with surrounding spaces resolves to the canonical company                                                | PASS   |
| Identical and nearly identical names             | `Kaveriya Trading` keeps all matching company numbers distinct; `India` remains meaningful in the company name                         | PASS   |
| Previous/current overlap                         | `Indrayani Healthcare Private Limited` keeps 2 current-name records and 2 previous-name records discoverable                           | PASS   |
| Exact ranking protection                         | Exact evidence is ranked ahead of fuzzy evidence; separate records are never merged by normalized name                                 | PASS   |
| Long input                                       | A 257-character query returns the explicit `too-long` state without entering fuzzy matching                                            | PASS   |

Exact identifier matches and controlled prefix matches have separate evidence labels. Approximate identifier results are also labeled as possible matches in the UI and never presented as exact matches.

### Filters

Actual filter assertions are in `src/search/search.comprehensive.test.ts`.

- `Kaveriya Trading` + state `Uttar Pradesh` returns exactly 1 record from Uttar Pradesh.
- `Kaveriya Trading` + status `Active` returns only active records.
- State `Uttar Pradesh` + status `Active` returns exactly 1 record, company number `U36548UP1993PTC155348`.
- State `Uttar Pradesh` + status `Strike Off` returns `no-results` while confirming there were records before filtering.
- Clearing filters restores the unfiltered six-record result set for `Kaveriya Trading`.

Result counts are derived from the filtered result set and the pre-filter result set, not hard-coded values.

### Company comparison

Selection and comparison assertions are in `src/comparison/comparison.test.ts`.

- Selecting and deselecting uses the unique company number.
- Two and three selections are supported.
- A fourth selection is rejected while three are selected.
- Individual removal and clear-all behavior pass.
- Selected records remain retained when a query or filter hides them.
- Comparison rows contain actual names, numbers, previous names, states, statuses, incorporation dates, and paid-up capital values from the CSV.
- Differing rows are marked for visual emphasis.
- Browser verification confirmed two selected records open the comparison dialog, and the dialog is labeled with `aria-labelledby="comparison-title"`.

## Edge-case coverage

The CSV-backed search matrix covers:

- empty and whitespace-only input;
- single-character input;
- invalid company numbers;
- random text;
- special punctuation and spacing;
- long input rejection;
- rapid query/clear state transitions.

No application defect was observed in these cases after the final run.

## Responsive and accessibility verification

The final browser pass captured and inspected the initial and active states at all requested widths. Every assertion below reported `horizontalOverflow: false`.

| CSS viewport | Initial state                    | Active state                        | Rows checked |
| -----------: | -------------------------------- | ----------------------------------- | -----------: |
|       1440px | centered heading, no filter rail | compact search, filters, results    |            6 |
|       1280px | centered heading, no filter rail | compact search, filters, results    |            1 |
|        768px | centered heading, no filter rail | mobile filter treatment and results |            1 |
|        390px | centered heading, no filter rail | mobile filter treatment and results |            6 |
|        360px | centered heading, no filter rail | mobile filter treatment and results |            1 |

The 1280/768/360 browser assertions also confirmed:

```text
initial heading: Find the right company.
initial filter rail: absent
active search: present
active landing heading: absent
Filter results: present in active search
Search results: present in active search
horizontal overflow: false
```

The interaction and accessibility checks confirmed:

- search input has an accessible label and visible focus styling;
- each comparison checkbox has a company-specific accessible name;
- the comparison panel uses `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`;
- opening the panel moves focus to Close;
- Escape closes the panel and returns focus to the comparison button;
- the two selected records remain selected after Escape;
- comparison table columns and field labels use table header semantics;
- the mobile comparison view remains scrollable within the panel without page-level horizontal overflow.

The actual keyboard browser result was:

```json
{
  "beforeEscape": {
    "dialog": true,
    "dialogLabel": "comparison-title",
    "focusedClass": "comparison-panel__close"
  },
  "afterEscape": {
    "dialog": false,
    "focusedClass": "comparison-bar__compare",
    "checked": 2
  }
}
```

Key foreground contrast checks after the final palette correction were measured at `5.08:1` for ivory text on terracotta, `10.78:1` for forest on ivory, and `14.53:1` for ink on ivory. The earlier terracotta token measured `3.78:1` for button text and was corrected before the final test run.

## Performance measurements

The performance test uses medians over repeated local operations in `src/verification/performance.test.ts`:

- dataset load and validation: 25 samples;
- search-index construction: 50 samples;
- exact search: 500 samples;
- fuzzy search: 25 samples;
- long-query rejection: 500 samples.

Latest measured output:

```json
{
  "environment": "win32 x64; Node v22.21.0",
  "datasetLoadAndValidationMs": 6.1209,
  "searchIndexConstructionMs": 6.3195,
  "exactSearchMs": 0.0063,
  "fuzzySearchMs": 32.0986,
  "longQueryMs": 0.0008
}
```

A browser instrumentation sample against the local Vite server reported `42.8ms` for the CSV resource transfer (`61,417` bytes). That sample also reported `1,880.7ms` navigation time and `1,878.9ms` DOMContentLoaded time; those navigation values include local browser startup and should not be interpreted as deployed-host performance.

The final `dist` directory measured:

- total uncompressed output: `330,988` bytes;
- JavaScript and CSS assets: `269,327` bytes uncompressed;
- generated JavaScript: `243,705` bytes, `76.08 kB` gzip;
- generated CSS: `25,622` bytes, `5.52 kB` gzip;
- copied CSV: `61,117` bytes.

## Bugs discovered and fixes

### Partial registration-number prefix gap

The original search pipeline handled exact numbers and fuzzy name searches, but a safe partial registration-number prefix was not consistently surfaced. This was fixed by adding controlled prefix matching for registration numbers and a distinct `Partial company number` evidence label. The behavior is covered by the CSV-backed test matrix.

### Terracotta contrast

The original terracotta token produced a measured `3.78:1` contrast ratio with ivory button text. The token was darkened to `#a64a2c`, producing `5.08:1` for that pair while retaining the approved forest-green, warm-ivory, and terracotta palette.

### Verification harness adjustment

An early performance test iteration count made fuzzy timing unnecessarily slow for a 600-record dataset. The harness now uses 25 median samples for fuzzy search; this is a test measurement correction, not a product behavior change.

## Screenshots

These are final captures from the current code. Initial screenshots show the centered search state; active screenshots show the compact search/results state.

### Desktop and laptop

![Initial 1440px](qa-screenshots/verification-initial-1440.png)

![Active 1440px](qa-screenshots/verification-active-1440.png)

![Initial 1280px](qa-screenshots/verification-initial-1280.png)

![Active 1280px](qa-screenshots/verification-active-1280.png)

### Tablet and mobile

![Initial 768px](qa-screenshots/verification-initial-768.png)

![Active 768px](qa-screenshots/verification-active-768.png)

![Initial 390px](qa-screenshots/verification-initial-390.png)

![Active 390px](qa-screenshots/verification-active-390.png)

![Initial 360px](qa-screenshots/verification-initial-360.png)

![Active 360px](qa-screenshots/verification-active-360.png)

### Comparison panel

![Comparison panel desktop](qa-screenshots/verification-comparison-1440.png)

![Comparison panel mobile](qa-screenshots/verification-comparison-390.png)

## Remaining limitations and submission blockers

- The application is intentionally client-side and uses the supplied CSV; it has no live registry API, backend, database, authentication, or server-side search.
- The supplied companies are fictional/demo records, so the interface is not a legal source of truth.
- Approximate identifier matches remain deliberately conservative and require user verification.
- No automated axe/Lighthouse scan was added. Accessibility evidence here is from semantic inspection, keyboard browser checks, focus behavior, responsive checks, and contrast measurements.
- Performance was measured on the local development server and local Node process; deployed-host latency and caching remain unmeasured.
- GitHub publication has been completed. Vercel deployment was prepared but not executed in this step.

### Final summary

| Area                                       | Status                               |
| ------------------------------------------ | ------------------------------------ |
| Search behavior                            | PASS                                 |
| Filters and counts                         | PASS                                 |
| Company comparison                         | PASS                                 |
| Edge cases                                 | PASS                                 |
| Responsive layout at 1440/1280/768/390/360 | PASS                                 |
| Keyboard and focus behavior                | PASS                                 |
| Contrast and semantic accessibility checks | PASS                                 |
| Automated tests                            | PASS — 29/29                         |
| Lint and formatting                        | PASS                                 |
| Type check and production build            | PASS                                 |
| GitHub publication                         | PASS — pushed to `main`              |
| Vercel deployment                          | NOT RUN — prepared, pending approval |

There are no code-level blockers remaining. The repository is published on GitHub and ready to be imported into Vercel; the only remaining operational step is the deployment itself.
