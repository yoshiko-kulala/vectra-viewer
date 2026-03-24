# vectra-viewer

Lightweight point cloud viewer for the web.

## Current Status

- Milestone 0 completed.
- Project scaffold: Vite + React + TypeScript.
- Basic UI layout available (toolbar / viewer area / sidebar).
- Test foundation enabled (Vitest + Playwright).

## Requirements

- Node.js 22+
- npm 11+

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Scripts

- `npm run dev`: start development server
- `npm run build`: production build
- `npm run preview`: preview built app
- `npm run lint`: run ESLint
- `npm run test`: run unit tests (Vitest)
- `npm run test:e2e`: run e2e tests (Playwright)
- `npm run format`: run Prettier check

## Sample Data

Sample files are available in `public/sample-data/`.

- `map0_converted.las`
- `map0_0_converted.las`
- `annotations.yaml`
- `docs/note_001.txt`
- `docs/guide_a.pdf` (placeholder)

Original LAS test files are also preserved in `test_data/`.

## Notes

- Current viewer panel is a scaffold. three.js integration starts from Milestone 1.
- `annotations.yaml` and `guide_a.pdf` are placeholder data for upcoming milestones.
