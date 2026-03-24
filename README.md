# vectra-viewer

Lightweight point cloud viewer for the web.

## Current Status

- Milestone 2 completed.
- Vite + React + TypeScript scaffold.
- three.js base viewer with OrbitControls and Reset View.
- PCD loading pipeline implemented (sample PCD load button).
- Internal common point-cloud format introduced.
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

## Milestone 2 Features

- `Load Sample PCD` button loads bundled sample PCD text.
- Point cloud is converted into internal format:
  - positions
  - optional colors
  - optional intensity
  - bounds
  - attribute flags
- Loaded point count and attribute availability are shown in sidebar.
- Initial camera is auto-fitted to loaded point cloud bounds.

## Test Data Policy

- Test data is **not tracked by Git**.
- Local test files can be placed under `test_data/` or `public/sample-data/` when needed.

## Notes

- LAS loading is not implemented yet (planned in Milestone 3).
- Display mode switching (RGB/intensity/mono) is planned in Milestone 4.
