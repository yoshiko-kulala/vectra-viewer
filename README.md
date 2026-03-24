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
- Sidebar shows source label, rendered/source point counts, sampling status, and RGB/intensity availability.
- LAS parser supports common point formats:
  - 0, 1, 2, 3, 6, 7, 8
  - LAS 1.0 to 1.4 (LAZ excluded)

## Large LAS Handling

- To avoid browser crashes on very large LAS files, initial render point count is automatically capped.
- Default cap is `800,000` points.
- If source point count exceeds the cap, points are uniformly sampled (`sampleStep` shown in sidebar).

## Test Data Policy

- Test data is **not tracked by Git**.
- If you want to use `Load Sample LAS`, place a LAS file at:
  - `public/sample-data/map0_converted.las` (local only, ignored by Git)

## Notes

- Display mode switching (RGB/intensity/mono) is planned in Milestone 4.
- LAZ (compressed LAS) is currently out of scope.
- If sample LAS is missing, Vite may return `index.html`; the app now shows an explicit guidance error.
