# vectra-viewer

Lightweight web point-cloud viewer built with React + three.js.

## Current Status

- Milestone 11 completed (through 22.2: annotation edit/save).
- PCD/LAS loading, display mode switching, annotation YAML loading, annotation selection, and attachment preview are implemented.
- Performance milestone (style update without geometry rebuild) is implemented.

## Requirements

- Node.js 22+
- npm 11+
- Browser: Chrome / Edge (latest stable recommended)

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Scripts

- `npm run dev`: start development server
- `npm run build`: production build
- `npm run preview`: preview production build
- `npm run lint`: run ESLint
- `npm run test`: run unit tests (Vitest)
- `npm run test:e2e`: run e2e tests (Playwright)
- `npm run format`: run Prettier check

## Quality Gate

Milestone acceptance uses the following checks:

```bash
npm run lint
npm run test
npm run build
npm run test:e2e
```

## Supported / Unsupported Formats

Supported:
- Point cloud: `.pcd`, `.las`
- Annotation attachment: `text`, `pdf`

Unsupported (current scope):
- `.laz`
- `.e57`
- Multi-point-cloud simultaneous rendering

## Sample Data Policy

- Test/sample data is **not tracked in Git**.
- Place local sample files manually under `public/sample-data/`.

Recommended local structure:

```text
public/
  sample-data/
    map0_converted.las
    docs/
      guide_a.pdf
      note_001.txt
```

Notes:
- `Load Sample LAS` expects `public/sample-data/map0_converted.las`.
- Annotation sample paths like `./docs/guide_a.pdf` are resolved under `/sample-data/`.

## Main Features

- Viewer controls: rotate / pan / zoom / reset view
- Display mode:
  - `mono`
  - `rgb` (enabled only when RGB exists)
  - `intensity` (enabled only when intensity exists)
- Point size and mono color controls
- LAS large-data sampling (render cap) with sampling metadata display
- Annotation YAML load and validation
- Annotation marker rendering / toggle / click selection
- Annotation point placement (viewer click)
- Annotation sidebar edit / delete
- Annotation YAML export download
- Sidebar annotation list with click-to-focus camera movement
- Draggable sidebar width resizer
- Sidebar attachment preview:
  - PDF: iframe preview + open link
  - Text: iframe preview + open link
- Non-fatal UI error handling for load/parse/attachment failures

## Performance Notes

- Point-cloud geometry is rebuilt only when source point-cloud data changes.
- Style updates (`mode`, `point size`, `mono color`) update material/color attributes without geometry reconstruction.
- Large LAS data is sampled for initial stable rendering (`sourcePointCount`, `sampleStep` shown in sidebar).

## OS Portability

- Development target: Ubuntu 20.04
- Runtime target: Ubuntu 20.04 / Windows 11
- Project scripts avoid OS-specific shell assumptions in normal usage (`npm` scripts only).

## Known Limitations

- No LAZ decompression support
- No E57 support
- No advanced PDF navigation features
- No LOD / tiled streaming yet
- If sample LAS path is missing, Vite may return `index.html`; app shows guidance error

## Manual Verification Checklist

- App launches in Chrome/Edge
- Viewer canvas appears and camera controls work
- Sample/local PCD and LAS load successfully
- Mode availability correctly enables/disables based on attributes
- Annotation list selection updates sidebar details and camera focus
- Annotation create / edit / delete / YAML download works
- PDF/text attachment preview renders for selected annotations
- Sidebar scroll and resize behavior works as expected

## Future Extensions

- LAZ support
- E57 conversion pipeline
- LOD / tiled streaming
- Camera state persistence and scene sharing
