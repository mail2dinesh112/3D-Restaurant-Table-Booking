# Frontend — 3D Restaurant Table Booking

React + Vite + TypeScript application for the interactive 3D restaurant booking platform.

Phase 1 provides the frontend foundation, Phase 2 adds the procedural first-person restaurant,
and Phase 3 adds table inspection and camera focus. Phase 5 replaces mock availability with the
existing Phase 4 API and adds the guest hold, confirmation and cancellation journey.

---

## 1. Requirements

| Tool    | Version                                             |
| ------- | --------------------------------------------------- |
| Node.js | 22.12+ or 24+ (verified on 24.14)                   |
| npm     | 10+ (verified on 11.11)                             |
| 3D      | React Three Fiber · Three.js · Drei                 |
| Backend | Existing FastAPI service on `http://localhost:8000` |

---

## 2. Installation

```bash
cd frontend
npm install
```

---

## 3. Environment Configuration

Copy the example file and adjust values if needed:

```bash
cp .env.example .env
```

All variables are optional — sensible defaults are declared in `src/config/env.ts`.

| Variable               | Default                 | Purpose                                      |
| ---------------------- | ----------------------- | -------------------------------------------- |
| `VITE_APP_NAME`        | `Urban Dining`          | Display name in the shell                    |
| `VITE_APP_ENV`         | `development`           | Environment label                            |
| `VITE_API_BASE_URL`    | `http://localhost:8000` | Backend origin, no trailing slash            |
| `VITE_API_PREFIX`      | `/`                     | Existing reservation routes are root-mounted |
| `VITE_API_HEALTH_PATH` | `/health`               | Database-aware readiness probe               |
| `VITE_API_TIMEOUT_MS`  | `5000`                  | Request timeout                              |

`src/config/env.ts` validates every value with Zod at startup and fails with a readable
message instead of issuing broken requests. It is the only module that reads `import.meta.env`.

### Backend connection probe

The frontend probes `GET /health`. It returns only a generic status and performs `SELECT 1`
against PostgreSQL; it does not expose database details. Swagger/OpenAPI can therefore be disabled
in production without breaking the connection indicator.

---

## 4. Commands

| Command                | Description                                             |
| ---------------------- | ------------------------------------------------------- |
| `npm run dev`          | Start the Vite dev server on `http://localhost:5173`    |
| `npm run build`        | Type-check, then produce a production bundle in `dist/` |
| `npm run preview`      | Serve the production bundle on `http://localhost:4173`  |
| `npm run lint`         | ESLint (flat config)                                    |
| `npm run lint:fix`     | ESLint with auto-fix                                    |
| `npm run typecheck`    | `tsc --noEmit` in strict mode                           |
| `npm run test`         | Run the Vitest suite once                               |
| `npm run test:watch`   | Run Vitest in watch mode                                |
| `npm run format`       | Prettier write                                          |
| `npm run format:check` | Prettier check (CI)                                     |

The dev server uses `strictPort: true` on port **5173** on purpose: the existing backend's
CORS allow-list contains `http://localhost:5173`, and a silent port change would break
cross-origin requests with a confusing error.

---

## 5. Project Structure

```text
frontend/
├── public/                     # Static assets
├── src/
│   ├── assets/                 # Bundled images/fonts
│   ├── components/
│   │   ├── common/             # StatusBadge, ConnectionStatusCard, ConnectionSettingsForm
│   │   ├── booking/            # Reservation preferences and guest/cancellation forms
│   │   ├── layout/             # AppShell
│   │   └── restaurant3d/       # R3F canvas, scene, furniture and movement/collision
│   ├── config/                 # env.ts, query-client.ts, validated scene layout
│   ├── hooks/                  # API, availability, hold and selection hooks
│   ├── pages/                  # Welcome, exploration, confirmation, cancellation
│   ├── routes/                 # Route table + browser router
│   ├── schemas/                # Zod API, booking form and restaurant layout schemas
│   ├── services/               # Axios client, reservation API and session persistence
│   ├── store/                  # Zustand UI store
│   ├── styles/                 # Tailwind entry + design tokens
│   ├── test/                   # Render helpers and fixtures
│   ├── types/                  # API types
│   ├── utils/                  # Restaurant-local reservation slot calculations
│   ├── App.tsx
│   └── main.tsx
├── .env.example
├── eslint.config.js
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vitest.setup.ts
```

---

## 6. Architecture Notes

### State ownership

| State                            | Owner                              |
| -------------------------------- | ---------------------------------- |
| Live availability and hold state | TanStack Query                     |
| Page-scoped table selection      | React state in `useTableSelection` |
| Persistent UI preferences        | Zustand                            |
| Form state and validation        | React Hook Form + Zod              |
| Hold credentials                 | `sessionStorage`                   |
| URL state                        | React Router                       |

Server data is never copied into Zustand, and no component owns a second copy of it.

### API client

`src/services/api-client.ts` centralises:

- the base URL and timeout,
- the JSON `Accept` header,
- response/error normalisation into `ApiError` (`status`, `code`, `details`).

It understands both response envelopes:

```json
{ "message": "Table held", "data": { } }
{ "error": { "message": "Hold expired", "code": "HOLD_EXPIRED" } }
```

The existing backend uses the first shape; new endpoints add a `code` field
(see `docs/PRD-AMENDMENTS.md`, D-20 / D-21).

### Restaurant preview (Phase 2)

- Open `/explore` from the welcome page to enter the full-screen restaurant.
- Drag with the primary mouse button to look around; use W/A/S/D, arrow keys or the mouse wheel
  to walk forward and backward.
- The scene layout is in `src/config/restaurantLayout.json` and is validated by
  `src/schemas/restaurant-layout.schema.ts`.
- The local layout provides room/table geometry only; table availability, active state and
  reservation details remain live data from the restaurant API.
- The 18 tables are arranged in four banks with 3.2-unit row spacing, an open central aisle,
  and clear entrance/reception approaches. Table IDs, capacities and live availability are
  unchanged.
- Tables, chairs, reception furniture, plants, wall details and lights use project-authored
  procedural geometry. No external GLB assets are bundled, so there are no third-party asset
  licenses to track in this phase.
- First-person movement uses player-radius XZ collision checks: rotated boxes match rectangular
  tables and chair footprints, while circles match round tables and plants. Short movement
  substeps and contact-normal sliding reduce tunnelling and corner sticking. Mouse-wheel travel
  is smoothed, capped to a 1.5-unit input burst, and sent through the same collision resolver.
  Wheel input is handled only over the 3D canvas, so the booking panel retains normal scrolling.
  Repeated chair parts are instanced.
- The WebGL-heavy experience is loaded on demand so the welcome page does not load the 3D scene.

### Table exploration (Phase 3 and Phase 5)

- Clicking a table opens a non-modal details panel and moves the camera along a route that
  respects the existing room, furniture and movement collision geometry. Close the panel to
  return to the saved exploration view.
- The table number and capacity remain visible in the scene. The status legend and details
  panel identify available, booked, held and selected states. Phase 3 selection is inspection;
  Phase 5 adds an explicit hold action only for available tables.
- The scene loads table geometry and live status from `GET /availability`. Inactive and
  too-small tables are hidden; booked and held tables remain inspectable but cannot be held.
- Reservation slots are generated from the returned restaurant hours, slot length and visit
  duration. The initial configuration request uses the confirmed `11:00` opening slot on a
  future date because the backend has no separate public configuration endpoint.

### Guest reservations (Phase 5)

- Choose a date, valid restaurant-local time and guest count before selecting a table.
- An explicit action creates a five-minute hold. The server token and opaque client-session UUID
  are stored only in `sessionStorage`; customer details are never persisted there.
- Once the server verifies the hold, the guest-details form appears directly in the table panel;
  the panel scrolls when its contents exceed a short viewport.
- On refresh, the frontend verifies the hold with `GET /holds/{hold_id}` and rebuilds the timer
  from the server's `expires_in_seconds` value. The booking POST is preceded by a fresh hold
  check and the UI shows confirmation only after the backend confirms and the reference lookup
  succeeds.
- Booking confirmation uses a minimum 15-second request timeout to reduce premature client
  aborts during the server-side booking transaction.
- Cancellation uses the existing `POST /bookings/cancel` route. Guests review an explicit final
  confirmation before the request; no booking details are shown before the backend validates
  the supplied reference and phone.
- Booking and cancellation network failures are shown as unverified, never as success.

### Path aliases

`@/` maps to `src/` in both Vite and TypeScript.

---

## 7. Testing

Vitest + React Testing Library + jsdom. Three areas are covered:

| File                                                        | Coverage                                        |
| ----------------------------------------------------------- | ----------------------------------------------- |
| `src/App.test.tsx`                                          | Application renders, shell and welcome route    |
| `src/pages/WelcomePage.test.tsx`                            | Welcome content, roadmap, 3D route link         |
| `src/components/common/ConnectionStatusCard.test.tsx`       | Loading, connected and unavailable states       |
| `src/config/restaurant-layout.test.ts`                      | Table count, capacity and footprint spacing     |
| `src/components/restaurant3d/restaurant-collisions.test.ts` | Accurate collision, sliding and room bounds     |
| `src/components/restaurant3d/camera-focus.test.ts`          | Walkable checkpoints and routes to all tables   |
| `src/services/table-availability.service.test.ts`           | Live availability route and response validation |
| `src/services/reservation-api.test.ts`                      | Booking confirmation request timeout            |
| `src/hooks/useTableSelection.test.ts`                       | Selection update and close behavior             |
| `src/utils/reservation-time.test.ts`                        | Restaurant-local slot generation                |
| `src/schemas/booking.schema.test.ts`                        | Guest phone and booking reference validation    |
| `src/pages/CancelBookingPage.test.tsx`                      | Explicit cancellation confirmation              |
| `src/pages/BookingConfirmationPage.test.tsx`                | Server verification before success display      |

Network calls are mocked at service boundaries, so tests never touch the real backend.

---

## 8. Backend Integration

- The frontend never modifies the backend.
- Development CORS is already configured for `http://localhost:5173`.
- The frontend can be pointed at a different origin at runtime through the
  **Connection settings** panel; the override is stored in `localStorage` and validated
  with Zod before use. Feature requests respect that same override.
- Reservation API paths are root-mounted: `/availability`, `/holds`, `/bookings`, and
  `/bookings/cancel`. Keep `VITE_API_PREFIX=/` unless the backend is explicitly versioned.

### Not yet implemented (later phases)

Admin tooling, restaurant layout management and production-scale distributed rate limiting.

---

## 9. Related Documentation

- `docs/PRD-AMENDMENTS.md` — resolved gaps and decisions carried into later phases.
- `docs/CODING-STANDARDS.md` — house style applied across backend and frontend.
