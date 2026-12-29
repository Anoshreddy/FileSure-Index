# FileSure Company Search

A production-oriented company search experience for Chartered Accountants,
lawyers and business owners.

## Current phase

The verified implementation is ready for GitHub publication and Vercel
deployment. It includes the approved hybrid search engine, the final
search-first interface, company comparison, responsive behavior and the
verification report. The UI provides distinct current-name, previous-name,
identifier and approximate-identifier match explanations.

## Dataset

The source dataset is the official FileSure CSV:

<https://careers.filesure.in/public/data/companies.csv>

The preserved source file is `companies.csv`. The browser-served copy is
`public/data/companies.csv`; both are kept unchanged from the downloaded
source.

## Commands

```bash
npm run dev
npm run build
npm test
npm run lint
npm run format:check
```

## Architecture

- React with TypeScript and Vite
- Static client-side application
- No backend, database, paid service or AI API
- Typed CSV loading and validation
- Custom hybrid search engine with deterministic exact matches, IDF-weighted
  token scoring, prefix matching and bounded fuzzy fallback
- Exact company-number matches are protected from weaker fuzzy matches;
  approximate identifiers are labeled separately
- Search results use `company_number` as the stable identity
- Original company names and records are never merged or deduplicated

## Search behavior

- Searches current registered names, previous names and company numbers.
- Preserves meaningful name tokens, including `India`, while treating legal
  suffix variants such as `Pvt`, `Private`, `Ltd` and `Limited` canonically.
- Supports partial names and controlled spelling tolerance.
- Caps query length at 256 characters and returns a clear long-query state.
- Applies state and status filters after ranking.

## Company comparison

- Results can be selected by unique company number for side-by-side comparison.
- A maximum of three records can be selected at once.
- Selections persist while the search query and filters change.
- Differing registered names, numbers, previous names, states, statuses,
  incorporation dates and paid-up capital values are highlighted in the
  comparison panel.

## QA captures

Rendered visual QA captures are stored in `qa-screenshots/` for the requested
desktop, tablet and mobile widths.

## Vercel deployment

This is a static Vite application and requires no environment variables or
backend services. The included `vercel.json` uses `npm ci`, `npm run build` and
`dist` as the output directory. The project can be imported directly from the
GitHub repository with the default Vercel settings.

## Development phases

- Phase 1: Dataset inspection and requirements analysis
- Phase 2: Technology stack and search architecture
- Phase 3: Original UI/UX design exploration
- Phase 4: Project initialization and foundation
- Phase 5: Search engine implementation
- Phase 6: Frontend development and integration
- Phase 7: Automated testing and bug fixes
- Phase 8: Responsive design, accessibility and performance
- Phase 9: Documentation and final verification
- Phase 10: GitHub and deployment
