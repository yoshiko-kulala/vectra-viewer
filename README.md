# vectra-viewer

Lightweight point cloud viewer for the web.

## Current Status

- Milestone 8 completed.
- three.js base viewer with OrbitControls and Reset View.
- PCD/LAS loading pipelines implemented.
- Display modes implemented: mono / RGB / intensity.
- YAML annotation loading, marker rendering, marker selection, and sidebar detail display implemented.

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

## Milestone 8 Features

- `Load Sample YAML` loads annotation data from a bundled YAML sample string.
- Toolbar supports local file loading for both `.pcd` and `.las`.
- Annotation YAML is parsed and validated (`id/title/description/position/attachment`).
- Annotation markers are rendered as visible red spheres in 3D space.
- Annotation visibility can be toggled with Annotations ON/OFF.
- Annotation markers can be clicked in the viewer to select details in the sidebar.
- Selected markers are highlighted and selection state is exposed for e2e checks.
- Sidebar annotation list supports click-to-focus camera movement to the selected annotation.
- Sidebar width can be resized by dragging the divider between viewer and sidebar.
- Point cloud geometry is rebuilt only when source data changes; style updates (mode/size/mono color) update material and color attributes without geometry reconstruction.
- Large LAS sampling remains enabled and sampling metadata is shown in sidebar.
- Selected annotation attachments are rendered in sidebar: PDF/text preview (iframe).
- Attachment load failures are shown as non-fatal error messages.
- YAML parse or validation errors are shown in the sidebar and do not crash the app.

## Display and Data Features

- Display mode switcher:
  - `mono`
  - `rgb` (enabled only when RGB is available)
  - `intensity` (enabled only when intensity is available)
- Point size control (`0.01` to `0.20`).
- Mono color picker for attribute-less clouds.
- UI automatically falls back to `mono` if selected mode is unavailable for loaded data.

## Large LAS Handling

- To avoid browser crashes on very large LAS files, initial render point count is automatically capped.
- Default cap is `800,000` points.
- If source point count exceeds the cap, points are uniformly sampled (`sampleStep` shown in sidebar).

## Test Data Policy

- Test data is **not tracked by Git**.
- If you want to use `Load Sample LAS`, place a LAS file at:
  - `public/sample-data/map0_converted.las` (local only, ignored by Git)

## Notes

- LAZ (compressed LAS) is currently out of scope.
- If sample LAS is missing, Vite may return `index.html`; the app shows an explicit guidance error.
