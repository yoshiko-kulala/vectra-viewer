# vectra-viewer

Lightweight point cloud viewer for the web.

## Current Status

- Milestone 3 completed.
- three.js base viewer with OrbitControls and Reset View.
- PCD loading pipeline implemented.
- LAS loading pipeline implemented.
- Internal common point-cloud format used by both PCD and LAS paths.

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

## Milestone 3 Features

- `Load Sample PCD`: loads embedded sample PCD and renders it.
- `Load Sample LAS`: loads local LAS from `/sample-data/map0_converted.las` if present.
- `Load LAS File`: loads user-selected `.las` file from local machine.
- Sidebar shows source label, point count, and RGB/intensity availability.
- LAS attributes are normalized into internal format:
  - `POSITION` -> `positions`
  - `COLOR_0` -> RGB colors
  - `intensity` -> float intensity array

## Test Data Policy

- Test data is **not tracked by Git**.
- If you want to use `Load Sample LAS`, place a LAS file at:
  - `public/sample-data/map0_converted.las` (local only, ignored by Git)

## Notes

- Display mode switching (RGB/intensity/mono) is planned in Milestone 4.
- `@loaders.gl/las` adds bundle size and emits a build warning from laz-perf's CommonJS bridge; functionality is unaffected.
