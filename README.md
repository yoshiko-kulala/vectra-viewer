# vectra-viewer

Lightweight point cloud viewer for the web.

## Current Status

- Milestone 1 completed.
- Vite + React + TypeScript project scaffold.
- three.js base viewer is running with OrbitControls.
- Reset View button is implemented.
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

## Test Data Policy

- Test data is **not tracked by Git**.
- Place local test files under `test_data/` or `public/sample-data/` as needed.

## Notes

- Point cloud loading is not implemented yet (planned from Milestone 2 onward).
- Current scene renders an empty viewer with grid/axes for baseline operation checks.
