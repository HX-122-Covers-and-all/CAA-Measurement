# CAA Measurement Engine

Measure real-world distances on photogrammetry models. Upload a video, set the scale from two
points with a known vertical distance, then place measurements on the 3D model and save them.

## Getting started

```bash
npm install --legacy-peer-deps   # npm 10 trips over an optional peer dependency without the flag
cp .env.example .env.local       # point VITE_API_BASE_URL at the backend
npm run dev
```

Sign-in uses five test accounts, listed with their roles in `src/config/accounts.ts`. Set their passwords in
`.env.local` (not committed) and restart the dev server:

```
VITE_ADMIN_PASSWORD=
VITE_SALES_PASSWORD=
VITE_AJAY_PASSWORD=
VITE_SPECIALIST_PASSWORD=
VITE_LAVKUSH_PASSWORD=
```

`npm run dev:mock` fills Projects and Jobs from `src/services/mock/mockProjects.json`, using the scans in
`public/test-data`. Edit the file and reload to see other data; times are hours before the page was loaded. Changes made
in the app are kept in the browser: call `resetMockData()` in its console to drop them.

The passwords end up in the built JavaScript, so this is a stand-in until there is a backend, not real security. A deployed build
needs the same variables at build time, or nobody can sign in to it.


| Script          | What it does                     |
| --------------- | -------------------------------- |
| `npm run dev`   | Start the dev server             |
| `npm run dev:mock` | Same, with a simulated backend and dummy projects |
| `npm run build` | Type-check and build for release |
| `npm run lint`  | Lint with oxlint                 |

## How it works

1. **Sign in** (`/login`). Admins see every project and the **Jobs** page (`/jobs`); Measurement Specialists and Sales
   Reps see the projects assigned to them. A Sales Rep opens a calibrated project with **View** and cannot change anything.
2. **Projects** (`/projects`) shows what each project needs next. **New project** takes the customer, product, cover
   style and video; the upload carries on in the background while the tab stays open.
3. **Workspace** (`/projects/:runId`) walks through three steps:
   - **Load Model** — upload an MP4, MOV, AVI, WMV, MPG or MPEG video (up to 5 GB). The workspace shows
     upload progress, then the backend's processing stage and percentage while it creates the 3D model.
     Processing can take several minutes; progress resumes when the project is reopened.
   - **Set Calibration** — click points A and B, then pick a reference object with a known height or enter a distance.
   - **Measure** — add measurements, choose straight-line or ΔX/ΔY/ΔZ, export CSV, and save. **Mark as complete** needs
     at least one measurement, a dimension for each, and everything saved. After a dimension is changed, the project must be marked as complete again.

Categories, cover styles, assigned people and completion are kept by the backend, so everybody sees the same; open pages
read them again every few seconds. Sign-in is not in the backend yet: it is behind `services/authApi.ts`; swap the export at
the end of that file for a version that calls it. Until then the backend cannot check who is calling.

A sign-in lasts 1 week (`SESSION_WEEKS` in `services/authApi.ts`). With unsaved measurements open, the panel waits for the
save before signing out.

## Project structure

```
src/
  app/          App shell, router and route paths
  components/   Shared components; ui/ holds the building blocks (Button, Dialog, Menu, …)
  features/     One folder per screen area
    auth/         Sign-in page and access checks
    projects/     Projects dashboard and its dialogs
    jobs/         Jobs page (Admin)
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
