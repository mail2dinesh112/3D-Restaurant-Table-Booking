# PRD Amendments & Resolved Decisions

**Document Version:** 1.0
**Applies to:** 3D Restaurant Table Booking Platform — MVP
**Status:** Living document — extended at the start of every phase
**Last Updated:** 01st DEC, 2026

---

## 0. Purpose

The base PRD (`PRD v1.0`) is the product source of truth for **scope and user journey**.
This document resolves the **ambiguities, gaps and internal inconsistencies** that would otherwise
force implementation guesses. Where this document and the base PRD disagree, **this document wins**,
and the deviation is recorded here.

Each decision carries:

| Field      | Meaning                                      |
| ---------- | -------------------------------------------- |
| **ID**     | Stable reference (`D-01`)                    |
| **Phase**  | Phase that implements it                     |
| **Status** | `Decided` / `Implemented` / `Needs approval` |

---

## 1. Ground Rules

1. The existing FastAPI backend (`backend/`) is **not** re-created, restructured or re-configured.
2. New backend routes follow the existing house style (see `docs/CODING-STANDARDS.md`).
3. The 3D scene is **data-driven**; no hard-coded table positions inside components.
4. Availability is **always derived**, never stored as a mutable boolean flag.
5. The server clock is the only authority for hold expiry.
6. Nothing customer-identifying is exposed by a publicly enumerable identifier.
7. Any change that requires touching the existing backend structure is listed in
   [§7 Needs Approval](#7-needs-approval) before implementation.

---

## 2. Time & Slot Algebra (Gap: undefined booking duration)

**D-01 — Slot duration is configuration, not a magic number.** `Implemented · Phase 4`
`restaurants` gains two columns (additive migration only):

| Column                     | Type    | Default | Purpose                                                 |
| -------------------------- | ------- | ------- | ------------------------------------------------------- |
| `slot_minutes`             | INTEGER | 30      | Offerable start times are multiples of this             |
| `default_duration_minutes` | INTEGER | 90      | Reservation length (`end_time = start_time + duration`) |

Last seating = `closing_time − default_duration_minutes`. All generated slot lists and
availability queries use these two values exclusively.

**D-02 — Intervals are half-open `[start, end)`.** `Implemented · Phase 4`
Back-to-back reservations are legal: 19:30–21:00 and 21:00–22:30 do not conflict.
Overlap test: `existing.start < requested.end AND existing.end > requested.start`.

**D-03 — Bookings use local wall-clock time.** `Implemented · Phase 4`
`booking_date` + `start_time` + `end_time` stay `DATE`/`TIME` (naive, restaurant-local).
`expires_at`, `created_at`, `cancelled_at` stay `TIMESTAMPTZ` in UTC.
Rationale: a 7:30 PM reservation must remain 7:30 PM across a DST boundary; only the hold
expiry needs an absolute instant.

**D-04 — Midnight-crossing hours are rejected at seed/validation time.** `Implemented · Phase 4`
MVP supports `opening_time < closing_time` only. Equal or inverted ranges raise `422`.
This removes an entire class of date-arithmetic bugs from the MVP.

**D-05 — "Future booking" is defined.** `Implemented · Phase 4`
Cancellable when `status = CONFIRMED` **and** `(booking_date + start_time) > now` in the
restaurant's timezone. Same-day bookings that already started are not cancellable.

---

## 3. Single Source of Truth for the Scene (Gap: duplicate table geometry)

**D-06 — Split ownership, merged at render time.** `Implemented · Phase 4`

| Concern                                                                        | Owner                                 |
| ------------------------------------------------------------------------------ | ------------------------------------- |
| `id`, `table_number`, `capacity`, `shape`, `position`, `rotation`, `is_active` | Database (`dining_tables`)            |
| Camera spawn, floor size, wall/obstacle geometry, decor, lighting, asset paths | `restaurant_scene_config.config_json` |

The scene JSON **no longer carries table geometry**. It carries `scene` metadata only. The frontend
joins availability rows (DB) with the scene descriptor (JSON) on `table_number`.
Phase 2 introduces a version-controlled, human-editable layout JSON as the geometry source for the
frontend scene. Phase 1 is frontend-foundation-only and must not seed or otherwise modify the
backend. Once the dining-table schema and API are approved, Phase 4 seeds `dining_tables` from that
same layout JSON; the database then supplies authoritative table geometry and availability to
customer-facing features. Until that integration exists, the frontend may render from the layout
JSON, but must not present its local data as live availability.

**D-07 — One identifier format.** `Implemented · Phase 4`
Every `id` is a UUID string. The illustrative `"table-001"` / `"restaurant-001"` strings are
replaced by UUIDs; `table_number` (`T01`) is the human-facing label and the join key for seeds.

**D-08 — Collision geometry is explicit scene data.** `Implemented · Phase 2`
The scene JSON gains `colliders: [{ type: "box", position: [x,y,z], size: [w,h,d] }]`.
Walls, the bar, the reception desk and the entrance are encoded there. Table colliders are derived
from `shape` + `position` + `capacity` at render time. No collider data depends on a GLB.

**D-09 — MVP renders procedurally; GLB is a drop-in later.** `Implemented · Phase 2`
The `assets` block stays in the schema, but Phase 2 ships Three.js primitives (boxes, cylinders,
torus, planes) for floor/walls/tables/chairs/lamps. This removes asset licensing, download size and
scale/origin risk from the critical path. Swapping a primitive for a GLB becomes a config change.

---

## 4. Availability & Holds (Gap: semantics of colour states)

**D-10 — Availability state is richer than the four colours.** `Implemented · Phase 4`
`GET /availability` returns `AVAILABLE | BOOKED | HELD | TOO_SMALL | INACTIVE`.
`TOO_SMALL` and `INACTIVE` are hidden (not rendered red) in the 3D scene. Colour mapping:

| State                                           | Visual       |
| ----------------------------------------------- | ------------ |
| `AVAILABLE`                                     | Green        |
| `BOOKED`, `TOO_SMALL`, `INACTIVE`               | Red / hidden |
| `HELD` by another session                       | Amber        |
| `AVAILABLE` held by _this_ session → `SELECTED` | Blue         |

Yellow therefore always means "someone else is holding it"; the moment the current session holds it,
it becomes blue. This resolves the PRD's own/other ambiguity.

**D-27 — Phase 3 selection is visual inspection only.** `Implemented · Phase 3`
In the Phase 3 mock preview, selecting any table (including booked or held tables) may add a
blue selection outline and open its details. The underlying availability remains unchanged and
is still identified by its status marker, badge and text. This client-side selection is not a
hold, does not reserve the table, and does not make an unavailable table bookable. D-10 remains
the rule for server-derived availability and holds in later phases.

**D-11 — Capacity rule.** `Implemented · Phase 4`
A table is offered when `capacity >= guest_count`. A party of 2 may book a 6-seater.
`guest_count` range: `1 … max(capacity of active tables)` (6 in the seed). No "best-fit only" rule.

**D-12 — One active hold per client session.** `Implemented · Phase 4`
Creating a hold releases any other `ACTIVE` hold owned by the same client-generated session UUID
(atomically). The UUID identifies the browser session but is not a hold credential; each hold still
uses a separate server-generated token. Prevents a single visitor freezing several tables.

**D-13 — Hold credential is `hold_id` + `session_token`.** `Implemented · Phase 4`
The backend generates the token (`secrets.token_urlsafe(32)`), returns it **once** and stores only
`sha256(token)` in `session_token_hash`. SHA-256 is sufficient because the token is high-entropy —
no bcrypt. `GET`/`DELETE /holds/{id}` require the token in `X-Hold-Session`; a bare UUID is not
authority.

**D-14 — Hold survives a page refresh.** `Implemented · Phase 5`
Frontend keeps `{ holdId, sessionToken, clientSessionId, tableId, tableNumber }` in
`sessionStorage`; customer details and expiry timestamps are not persisted. On mount,
`GET /holds/{id}` verifies the credentials and rehydrates the countdown from the server's relative
TTL. Expired, invalid or mismatched credentials are cleared and availability is refreshed.

**D-15 — Hold response carries a relative TTL.** `Implemented · Phase 4`
Response includes `expires_in_seconds` **and** `expires_at`. The countdown is computed from
`expires_in_seconds` to stay correct when the client clock is wrong; `expires_at` is display-only.

**D-16 — Expiry is enforced twice.** `Implemented · Phase 4`
Every availability/overlap query filters `status = 'ACTIVE' AND expires_at > now()`, so a missed
cleanup run can never block a table. A background task flips stale rows to `EXPIRED` every 60 s as
bookkeeping only.

---

## 5. Concurrency & Data Integrity

**D-17 — Serialize per table, then constrain.** `Implemented · Phase 4`
Hold creation and booking confirmation run inside one transaction:

1. `SELECT id FROM dining_tables WHERE id = :table_id FOR UPDATE` — serializes competing requests
   for the _same_ table only (no global lock).
2. Re-check overlap against confirmed bookings and unexpired holds.
3. Insert / convert.
4. Commit.

Backstop: `EXCLUDE USING gist (table_id WITH =, slot WITH &&) WHERE (status = 'CONFIRMED')` on
bookings (`slot` = generated `tsrange`; requires `btree_gist`). Constraints alone are insufficient
because they cannot express `now()` for holds — hence the row lock.

**D-18 — `guest_count` is stored on the hold.** `Implemented · Phase 4`
Confirmation re-validates `hold.guest_count == booking.guest_count` and capacity, closing the
"hold 2 seats, book 6" hole.

**D-19 — Booking references are non-enumerable.** `Implemented · Phase 4`
Format `UD-XXXXXXXX`, 8 characters from the 31-character ambiguity-avoidance alphabet
(`23456789ACDEFGHJKLMNPQRSTUVWXYZ`), generated with `secrets.choice`, unique-indexed, retried on
collision. This alphabet has about 39.6 bits of entropy (~40 bits) and is not guessable at the
public rate limit. The earlier "32-character" count was incorrect; the alphabet itself is retained.

---

## 6. API Contract, Errors & Security

**D-20 — Keep the existing envelope; add a machine-readable code.** `Implemented · Phase 4`
The existing backend returns `{"message": "...", "data": ...}`. New endpoints keep that shape and add
`"code"` on errors. The frontend client normalises both `{message, code}` and
`{error: {message, code}}` so legacy and new responses behave identically.

**D-21 — Machine-readable status codes.** `Implemented · Phase 4`

| Situation                          | Status | Code                |
| ---------------------------------- | ------ | ------------------- |
| Table no longer available          | 409    | `TABLE_UNAVAILABLE` |
| Hold expired                       | 410    | `HOLD_EXPIRED`      |
| Hold belongs to another session    | 403    | `HOLD_FORBIDDEN`    |
| Booking already cancelled          | 409    | `ALREADY_CANCELLED` |
| Booking in the past                | 422    | `BOOKING_IN_PAST`   |
| Outside operating hours / bad slot | 422    | `INVALID_SLOT`      |
| Rate limited                       | 429    | `RATE_LIMITED`      |
| Not found                          | 404    | `NOT_FOUND`         |

**D-22 — Public booking lookup hides the phone.** `Implemented · Phase 4 / Phase 5`
`POST /bookings` returns the confirmed payload; the frontend navigates only after that successful
response. The confirmation page then verifies the reference with `GET /bookings/{reference}`,
which returns `customer_phone` masked (`******3210`). The full phone is not persisted. Cancellation
still requires the reference **and** full phone.

**D-23 — Phone numbers are normalised to E.164.** `Implemented · Phase 5`
Store `+<country><number>`. Default region `IN` (+91) when no `+` is supplied; strip spaces, dashes
and a leading `0`. Zod (frontend) and Pydantic (backend) share the identical rule, otherwise
cancellation verification fails for legitimate users.

**D-24 — Rate limiting without new infrastructure.** `Implemented · Phase 4`
Small in-process sliding-window dependency (`app/api/common/rate_limit.py`) — no Redis for MVP.
Limits: `POST /holds` 10/min/IP, `POST /bookings` 5/min/IP, `POST /bookings/cancel` 5/min/IP.
Documented as single-process only; revisit if the deployment scales horizontally.

**D-25 — Preserve the existing CORS policy.** `Implemented · Phase 1`
The existing backend's development fallback includes `http://localhost:5173` when
`CORS_ALLOW_ORIGINS` is unset. An explicit environment value replaces that fallback, so the
effective origin still depends on backend runtime configuration. Browser origins are exact:
`http://127.0.0.1:5173` is not interchangeable with `http://localhost:5173`. Use the configured
`localhost` origin unless the backend allow-list is explicitly changed with approval. Keep Vite on
**5173** with `strictPort: true`; do not widen or change backend CORS as part of Phase 1.

**D-26 — Production connection checks use a database-aware readiness endpoint.**
`Implemented · Phase 6`
Phase 1 used `/api/openapi.json` as a development reachability probe. Phase 6 adds `GET /health`,
which executes `SELECT 1`, returns only a generic status, and is available when API documentation
is disabled. This checks database readiness without exposing connection details.

**D-28 — Use the Phase 4 root-mounted API contract.** `Implemented · Phase 5`
Reservation routes are mounted at `/availability`, `/holds`, and `/bookings`; the frontend API
prefix defaults to `/`. Do not add `/api/v1` until API versioning receives separate approval.

**D-29 — Derive booking choices from restaurant configuration.** `Implemented · Phase 5`
The frontend bootstraps configuration through the existing availability endpoint using a verified
future date and the currently confirmed `11:00` opening time. It then derives dates and start-time
slots from the returned restaurant timezone, hours, slot length and reservation duration. No new
configuration route or arbitrary slot list is introduced.

**D-30 — Cancellation requires an explicit final action.** `Implemented · Phase 5`
The API has no non-mutating booking/phone verification endpoint. The frontend therefore displays
only the guest-entered reference before cancellation and sends the existing cancellation request
only after an explicit final confirmation. No booking details are revealed before that server
request validates both supplied values.

**D-31 — Uncertain network outcomes are not success.** `Implemented · Phase 5`
If a booking or cancellation request times out or loses its connection, the frontend reports that
the result could not be verified and never displays a success state. It does not automatically
retry a potentially committed mutation.

---

## 7. Needs Approval

| Item                                 | Why                                                                                                 | Blocked phase |
| ------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------- |
| Mount future routers under `/api/v1` | Existing Phase 4 routers remain root-mounted; versioning requires a separate API contract decision. | Later         |

The user explicitly approved the `btree_gist` extension and confirmed the configured database is
dedicated non-production test data. Phase 4 therefore adds the slot/duration columns, enables the
extension in the additive migration, and seeds the 18 existing layout tables. The API remains
root-mounted until `/api/v1` receives separate approval.

The user confirmed daily operating hours of `11:00`–`23:00` in `Asia/Kolkata`, and selected a
client-generated session UUID plus a separate server-generated hold token.

---

## 8. Resolved Inconsistencies

| PRD statement                                                              | Resolution                                                                                            |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `POST /holds` returns a session token, but refresh handling is unspecified | D-13, D-14                                                                                            |
| "Temporary hold" colour has no own/other distinction                       | D-10                                                                                                  |
| Table geometry stored in both `dining_tables` and scene JSON               | D-06                                                                                                  |
| Scene JSON ids (`table-001`) vs UUID database ids                          | D-07                                                                                                  |
| "Mouse drag to look" + "mouse click to select" share one gesture           | Threat model: drag threshold of 6 px / 250 ms; a click that moved more is a drag                      |
| Mobile excluded, but an on-screen joystick is mentioned                    | Joystick dropped; desktop-first at `min-width: 1280px`                                                |
| GLB assets referenced but not provided                                     | Phase 2 uses original procedural geometry; add GLBs only after license and optimization checks (D-09) |
| `GET /bookings/{ref}` leaks the phone while cancellation requires it       | D-22                                                                                                  |
| Cleaning task vs immediate expiry                                          | D-16                                                                                                  |
| Four client state libraries with no ownership rule                         | TanStack Query = server state; Zustand = UI/interaction state; RHF + Zod = form state                 |

---

## 9. Change Log

| Date           | Version | Change                                                                                                          |
| -------------- | ------- | --------------------------------------------------------------------------------------------------------------- |
| 01st DEC, 2026 | 1.0     | Initial gap resolution for Phases 1–6                                                                           |
| 01st DEC, 2026 | 1.0     | Clarified that Phase 1 cannot seed backend data; documented Phase 1 probe and conditional CORS behavior         |
| 01st DEC, 2026 | 1.0     | Implemented the Phase 2 local layout, explicit colliders and procedural scene; backend seeding remains deferred |
| 01st DEC, 2026 | 1.0     | Implemented Phase 4 reservation schema, PostgreSQL safeguards, API contracts, and seeded restaurant layout      |
| 01st DEC, 2026 | 1.0     | Integrated Phase 5 booking, hold, confirmation, and cancellation flows in the frontend                          |
| 01st DEC, 2026 | 1.0     | Hardened Phase 6 configuration/dependencies and fixed the hold response contract; automated and browser E2E checks pass |

## 10. Phase 6 Readiness

Application hardening and automated validation are complete for the non-production environment:
backend regression tests, frontend lint/typecheck/tests/build, dependency audits, database readiness,
and Alembic current-version checks passed. The full browser journey also passed: hold creation,
confirmation lookup, and cancellation. The test booking was verified `CANCELLED` in PostgreSQL,
with no active hold remaining.

The browser journey exposed a contract mismatch: hold creation committed in the API, but the
frontend rejected the response because `table_id` was missing at the top level. The API now includes
that field and a backend regression test covers it.

This does **not** certify a production deployment. Before production, configure deployment-specific
HTTPS origins, trusted proxy IPs, database credentials/TLS, backups, monitoring, and shared rate
limiting for multi-process or multi-instance operation. Review the remaining third-party
deprecation warning and frontend bundle-size warnings; do not suppress them without addressing
their causes.
