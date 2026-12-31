# CAA Measurement Engine

Measure real-world distances on photogrammetry models. Upload a video, set the scale from two
points with a known vertical distance, then place measurements on the 3D model and save them.

## Getting started

```bash
npm install --legacy-peer-deps   # npm 10 trips over an optional peer dependency without the flag
cp .env.example .env.local       # point VITE_API_BASE_URL at the backend
npm run dev
```

| Script          | What it does                     |
| --------------- | -------------------------------- |
| `npm run dev`   | Start the dev server             |
| `npm run build` | Type-check and build for release |
| `npm run lint`  | Lint with oxlint                 |

## How it works

1. **Projects** (`/projects`) lists all projects with their status. **New project** asks for a name and
   a video, and starts the upload.
2. **Workspace** (`/projects/:runId`) walks through three steps:
   - **Upload** — an MP4, MOV, AVI, WMV or MPG video (up to 10 GB) goes straight to S3 in parts. An
     interrupted upload continues after choosing the same file again. Then the workspace shows the
     processing stage until the 3D model is ready. Uploading and processing can be cancelled.
   - **Calibration** — click points A and B and enter their real vertical distance.
   - **Measure** — add measurements, choose straight-line or ΔX/ΔY/ΔZ, export CSV, and save.
     The backend cannot store measurements yet, so they are **saved in this browser only**
     (`services/browserSaves.ts`).

The backend is `itwin-backend`. Its `CORS_ORIGINS` and the CORS rule of the S3 bucket must both allow
the address of this app, for example `http://localhost:5173`.

## Project structure

```
src/
  app/          App shell, router and route paths
  components/   Shared components; ui/ holds the building blocks (Button, Dialog, Menu, …)
  features/     One folder per screen area
    projects/     Projects page and New project dialog
    workspace/    Workspace page, top bar, step indicator, upload panel, viewport controls
    calibration/  Calibration panel
    measurements/ Measurement list panel
    scene/        three.js scene: canvas, model, markers, lines, labels (+ hooks/)
  hooks/        Shared React hooks (stores access, shortcuts, file drop, unsaved-changes guard, …)
  services/     HTTP client and the runs API
  stores/       MobX stores — all app state and behaviour lives here
  types/        Shared TypeScript types
  utils/        Pure helpers (units, geometry, CSV, ZIP checks, snapping, formatting, …)
  styles/       Tailwind entry and theme
```

Conventions:

- Components only render. They read MobX stores via `useStores()` and call store actions.
- Logic that touches the DOM or three.js events lives in hooks; pure calculations live in `utils/`.
- Styling is Tailwind; design tokens are in `src/styles/index.css`.
