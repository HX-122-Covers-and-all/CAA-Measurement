# Measurement Engine v3: implementation plan

Status: built.

Design source: "Covers&All: Measurement Engine v3" (Sign in, Projects dashboard, Jobs, Set scale, Measure).

## 1. Scope

| Area | What happens |
| --- | --- |
| Sign in | New, as designed, without the Demo accounts section |
| Projects dashboard | Rebuilt as designed |
| New project, Assign, Upload a new video dialogs | New, as designed |
| Jobs (Admin) | New, limited to what the live API can report (section 6) |
| Load Model step | Restyled; same upload and processing behaviour |
| Set Calibration step | Rebuilt as designed, with real reference object names |
| Measure step | Unchanged: same tools (Straight, Diameter, Spline), panel, values, CSV and top bar |

Not included: "Mark as complete", "Reopen", view-only measuring for Sales Reps, and the design's per-product
measurement lists and new measurement types. The dashboard's Completed tab is built, but shows 0 until completion exists.

One visible effect on Measure: the design's font (Plus Jakarta Sans) replaces Inter across the app, so the text does not
change style between calibration and measuring.

## 2. Decisions

1. The live API stays in use for projects, video upload, 3D model creation and saving.
2. Sign-in, roles, assignments, product category and cover style are stored in the browser, linked by run ID.
3. Three test accounts, with emails and roles in a constants file.
4. Reference objects show their real names and heights.
5. Measure stays as it is today.

## 3. User flow

1. `/login`: a valid sign-in goes to `/projects`. Signed-out visitors to any other page are sent to `/login`, then back.
2. `/projects`: Admin and Sales Rep can create a project (customer name, category, cover style, video).
3. The run is created, the video uploads in the background, and the row shows its progress.
4. When the model is ready, the row shows "Needs calibration" with a Calibrate button (Admin and Specialist).
5. `/projects/:runId`: Load Model, then Set Calibration, then Measure.
6. "Apply scale" goes to Measure. Returning to a calibrated project shows "Scale set" and "Continue to measure".

### Roles

| | Admin | Measurement Specialist | Sales Rep |
| --- | --- | --- | --- |
| Projects shown | All | Assigned to them | Assigned to them |
| Create project | Yes | No | Yes (assigned to themselves) |
| Assign people | Yes | No | No |
| Upload a replacement video | Yes | No | Yes |
| Calibrate and measure | Yes | Yes | No |
| Jobs page | Yes | No | No |

The design lets Sales Reps view measurements. Without a view-only mode they could edit them, so the workspace stays closed
to Sales Reps in this phase and shows the design's "Calibration is done by the specialist" message.

## 4. Sign in

`src/config/accounts.ts` holds the accounts:

| Email | Role |
| --- | --- |
| bhavya@hexacoder.com | Admin |
| krisha@hexacoder.com | Sales Rep |
| malhar@hexacoder.com | Measurement Specialist |

- Passwords are not written in the source. They are read from `VITE_ADMIN_PASSWORD`, `VITE_SALES_PASSWORD` and
  `VITE_SPECIALIST_PASSWORD`, set in an untracked local env file. An account with no password set cannot sign in.
- Vite places these values in the built JavaScript, so this is a stand-in for sign-in, not security. The live API itself
  has no sign-in and stays reachable by anyone who has its address.
- The session keeps only the account ID in localStorage, never the password.
- Includes show/hide password, the design's two error messages, Enter to submit, and Sign out in the account menu.

## 5. Projects dashboard

- Header with logo, Projects and Jobs links (Jobs for Admin only) and the account menu.
- Tabs with counts: All projects, New video needed, Needs calibration, Ready to measure, Processing, Completed, and
  Unassigned (Admin only).
- Search by customer or cover style. Filters for product, specialist, sales rep and date created, including a custom range.
- Rows sorted with blocked work first, then newest. Empty state with "Clear filters".
- Filters need fields the API does not have, so all runs are loaded (100 per request) and filtered in the browser. This
  replaces the current page-by-page list.

### Status mapping

| API state | Dashboard status |
| --- | --- |
| Video uploading in this tab | Uploading video, with % |
| `queued`, `processing` | Building 3D model, with % when reported |
| `failed` | New video needed |
| `created`, made with the new form, no upload running | New video needed |
| `created`, older and empty | Hidden, as today |
| `converted`, or `saved` without a scale | Needs calibration |
| `saved` with a scale | Ready to measure |

The run list does not say whether a scale is set, and the app saves automatically once a model is ready, so `saved` alone is
not enough. The app will read each saved run's metadata once in the background (at most 4 at a time) and cache the answer
by `saved_at`.

### Existing projects

Existing runs have no category, cover style or people. They appear to Admins as Unassigned with "Style not set", and
calibration offers a general set of reference objects.

### New project and replacement video

- The API needs a run before it accepts a video, so the upload starts on "Create project", not when the file is chosen.
- Upload code moves out of `ProjectStore` into its own store, so uploads run without the project being open.
- Existing file types and the 5 GB limit stay. Closing the tab during an upload shows a warning.
- If the upload fails, the project stays in the list with "Upload video".
- The duplicate name check stays.

## 6. Jobs (Admin)

Built as designed: status counts, search, product and date filters, expandable rows and the history for each project.
The live API limits what is real:

| Design element | This phase |
| --- | --- |
| Job number | Short form of the run ID; the API has no job numbers |
| Status, start and finish | From run status, recorded upload time (or `created_at`) and `converted_at` |
| Steps | Current step from `stage`; no time or attempts per step, shown as "–" |
| Add texture step | Left out; the API does not report it |
| Failure reason | The API's `error` text |
| History of earlier videos | Only uploads made in this browser |
| Stuck over 4 h | Worked out from the start time |
| Cancel and Retry | Not shown; the API has no endpoint for them |

No sample jobs or sample customers from the design are added.

## 7. Workspace up to calibration

### Load Model

- Steps are renamed Load Model, Set Calibration, Measure.
- On these two steps the top bar follows the design: home link, project name, steps, save status, Save Progress.
- Upload, progress, retry and cancel keep working as they do now.

### Set Calibration

- Header with "Not set" or "Scale set", the unit picker, and the product category and cover style.
- Points A and B with Click the model, Placed, Waiting and Re-pick. Snapping, dragging, magnifier and undo stay.
- Once both points are placed, four reference objects appear for the product category:

| Category | Reference objects |
| --- | --- |
| Kitchen island, Grill | Interior door 80 in, Kitchen counter 36 in, Bar counter 42 in, Bar stool seat 30 in |
| Sectional sofa, Table | Sofa seat 18 in, Table top 30 in, Door handle 36 in, Interior door 80 in |
| Not set | Interior door 80 in, Kitchen counter 36 in, Table top 30 in, Sofa seat 18 in |

- A reference object fills in its height and uses the vertical distance. Changing the unit converts it.
- "Custom" shows Real distance A → B and the scaling method: Absolute, Vertical, Horizontal or Depth.
- Footer: Back, Apply scale, and Continue to measure when a scale is set.
- mm stays in the unit list. The design leaves it out, but saved projects may use it.
- The chosen reference is saved as a new optional field, `calReference`. Older saves open as Custom.

## 8. Code structure

```
src/config/accounts.ts, products.ts      Test accounts; categories, cover styles, outlines, reference objects
src/types/auth.ts, projectMeta.ts
src/services/authApi.ts                  Interface + browser version
src/services/projectMetaApi.ts           Interface + browser version (category, style, people, uploads)
src/stores/AuthStore, ProjectMetaStore, UploadsStore, JobsStore
src/stores/ProjectsListStore.ts          Loads all runs, joins browser data, filters, counts
src/stores/TestProjectsStore.ts          The previous list, now only for /test-upload
src/utils/projectStatus.ts, jobs.ts, dateFilter.ts, videoFile.ts
src/features/auth/, projects/, jobs/, calibration/
src/components/                          AppHeader, AccountMenu, FilterMenu, DateFilterMenu, SearchField
```

To move to a real backend, write a second version of each service interface and switch it in one place. Pages and stores
do not change.

`/test-upload` keeps its current list page and stays open without sign-in. It shares the new calibration panel.

## 9. Limits of browser storage

- Assignments, categories and cover styles exist only in the browser where they were entered. A project assigned by the
  Admin on one computer will not appear for the Specialist on another.
- Clearing browser data removes them. Runs, models, scales and measurements are safe because they are on the live API.

## 10. Build order

| Phase | Work | Done when |
| --- | --- | --- |
| 1 | Font, colours, shared components, constants, service interfaces | Existing screens still work |
| 2 | Sign in, route protection, roles, account menu | Each account sees only what its role allows |
| 3 | Dashboard, filters, status mapping, Assign | Live runs show the right status and filters combine correctly |
| 4 | Uploads store, New project, replacement video | Upload continues while moving between pages |
| 5 | Load Model and Set Calibration | All references, Custom modes and unit changes give the right scale |
| 6 | Jobs | Matches live run states |
| 7 | Full check and update of README and handoff docs | All checks below pass |

## 11. Checks

- The 78 existing tests keep passing, plus type-check, lint and build.
- New unit tests: sign-in and roles, status mapping, filters and counts, reference heights and unit conversion, scale from
  each mode, and opening older saves without `calReference`.
- In the browser: the full flow for each role, and a comparison of every screen with the design at 1280 × 800 and on a
  narrow window.
- Measure: create, edit, save and export each measurement type, and compare with today's behaviour.
- Uploads are tested in mock mode, so no test projects are created on the live API.

## 12. Needed before or during the build

1. The Covers & All logo. It is stored in the design, which is owned by another account. Until then: the current logo.
