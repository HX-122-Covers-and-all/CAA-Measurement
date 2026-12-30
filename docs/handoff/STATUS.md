# Status

## 2026-12-30: Dummy data for Projects and Jobs

Done:
- `npm run dev:mock` shows 14 projects and 15 jobs from `src/services/mock/mockProjects.json`. Nothing changes for `npm run dev` or a release build.
- Projects with a model use the five scans in `public/test-data`, so they can be calibrated, measured and saved (in the browser only).

Note:
- Calibration lengths and sizes in the dummy data are made up, not real measurements.
- Completed projects and cancelled jobs stay at 0: the app cannot reach those states yet.

## 2026-12-29: Measurement Engine v3 screens

Done: sign in, projects dashboard, New project / Assign / Upload a new video, Jobs, Load Model, Set Calibration.
Plan, decisions and limits: `../measurement-engine-v3-plan.md`. Measure is unchanged apart from the font.

Note:
- People, categories and cover styles are stored in the browser only.
- The Covers & All logo is in `src/assets/logo.png` (336 x 66). An SVG from the client would be better if it is ever shown larger.
- Later: Mark as complete, view-only measuring for Sales Reps, job cancel and retry (no API for them).


## 2026-12-24: Diameter measurement

Done:
- New > Diameter: 3 clicks on the circle and it is finished. There is no 4th click, and nothing follows the pointer.
- A line runs straight across the circle, and the row shows the diameter (Ø). The radius is not shown anywhere.
- Only the last clicked point can be dragged. Dragging it resizes the circle around the same center, in the circle's plane.

Files:
- `src/utils/circle.ts`
- `src/features/scene/objects/CircleObject.tsx`
- `src/stores/MeasurementStore.ts`
- `src/features/measurements/CircleValues.tsx` was removed.

Data model (unchanged): kind `circle`; `a` = center; `b` = last clicked point; `circle.points` = the 3 clicks.

CSV: no new columns. Type is "diameter" and the value is the diameter.

Note:
- Not tested on a real scan.
- Briefs and reports: `antigravity/diameter-brief.md`, `antigravity/diameter-report.md`, `antigravity/diameter-fix-1-brief.md`, `antigravity/diameter-fix-1-report.md`.

## 2026-12-24: static history under /test-upload

Done:
- `/test-upload` lists projects from `public/test-data/index.json`; `/test-upload/:runId` opens the workspace; `/test-upload/new` is the local GLB upload page. `/projects` still uses the backend.
- Data: five models from the owner's drive zip (cage, canopy tent, circular seating, egg-shaped chair, table and chair set). Videos were re-encoded to 1080p H.264. The earlier S3 data and its stash were removed at the owner's request.
- Saving: with `npm run dev` or `npm run preview`, Save rewrites `public/test-data/<run>/metadata.json` (`viteTestData.ts`). On a deployed build it is kept in the browser's localStorage only.
- No scale or measurements are preset.

Note:
- Files in `public/` are committed and publicly downloadable once deployed (owner accepted this for now).
