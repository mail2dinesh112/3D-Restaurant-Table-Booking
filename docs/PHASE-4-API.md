# Phase 4 Reservation API

Phase 4 extends the existing FastAPI application. It does not create another backend or mount a
new API prefix. Routes are root-mounted because approval to add `/api/v1` has not been given.

## Database setup

The additive Alembic revision creates the restaurant, dining-table, scene configuration, client
session, hold, and booking tables. It seeds the 18 table UUIDs and non-table scene configuration
from `frontend/src/config/restaurantLayout.json`, with the confirmed operating hours:

- Timezone: `Asia/Kolkata`
- Daily hours: `11:00`–`23:00`
- Slot increment: 30 minutes from opening
- Reservation duration: 90 minutes
- Hold lifetime: five minutes

Install the existing backend requirements plus the test runner, then apply the migration from the
backend directory:

```powershell
python -m pip install -r requirements-dev.txt
python -m alembic upgrade head
```

The migration enables the approved PostgreSQL `btree_gist` extension and adds a partial exclusion
constraint to prevent overlapping confirmed bookings. Downgrading this revision drops the new
booking tables and their data; do not use downgrade as a routine test cleanup.

## Common rules

All success responses use:

```json
{"message": "…", "data": {}}
```

Errors use:

```json
{"message": "…", "data": null, "code": "MACHINE_READABLE_CODE"}
```

Reservation dates and times are restaurant-local ISO values. `reservation_date` is `YYYY-MM-DD`;
`start_time` is `HH:mm`. The server calculates the end time using the restaurant's configured
duration. Start times must be future times on a 30-minute slot, and the reservation must finish by
closing. Intervals are half-open (`[start, end)`), so adjacent bookings are allowed.

Customer phones are stored in E.164 format. A number without `+` is interpreted as an Indian number;
spaces, parentheses, hyphens, and one leading domestic `0` are stripped. Explicit international
`+` numbers are accepted when they match E.164 syntax.

## Endpoints

### `GET /health`

Returns `{"status":"ok"}` after executing a lightweight PostgreSQL `SELECT 1`; database failures
return `503` with only `{"status":"unavailable"}`. This readiness route is not included in
OpenAPI, so production can keep Swagger disabled while still exposing a useful health check.

### `GET /availability`

Query parameters:

| Name | Required | Meaning |
|---|---:|---|
| `reservation_date` | yes | Restaurant-local booking date |
| `start_time` | yes | Offered slot start |
| `guest_count` | yes | Party size; 1 through the active-table maximum |
| `client_session_id` | no | Client-generated UUID, used to identify its own hold |

Returns the restaurant's hours, scene configuration, and table geometry/status. Status is derived
from capacity, active bookings, and unexpired holds: `AVAILABLE`, `BOOKED`, `HELD`, `TOO_SMALL`,
`INACTIVE`, or `SELECTED` when the supplied client session owns the active hold.

### `POST /holds`

Request body:

```json
{
  "table_id": "7db09ba8-48ad-4b35-9b71-000000000001",
  "client_session_id": "a client-generated UUID",
  "reservation_date": "2030-01-15",
  "start_time": "19:00",
  "guest_count": 2
}
```

Returns `201` with `hold_id`, `table_id`, a server-generated `session_token`, `expires_at`, and
`expires_in_seconds`. The token is returned only once; store it with the hold ID in session storage.
Creating another valid hold for the same client session releases its prior active hold atomically.
Limited to 10 requests per minute per client IP.

### `GET /holds/{hold_id}` and `DELETE /holds/{hold_id}`

Both require the `X-Hold-Session` header containing the hold's server-issued token. GET rehydrates
an active hold; DELETE releases it. Expired holds return `410 HOLD_EXPIRED`. A UUID without its
matching token is not authorization.

### `POST /bookings`

Requires `X-Hold-Session` and accepts:

```json
{
  "hold_id": "the hold UUID",
  "guest_count": 2,
  "customer_name": "Guest Name",
  "customer_phone": "9876543210"
}
```

The requested guest count must equal the held count and fit the table. Confirmation converts the
hold and inserts the booking in one transaction. The `201` response contains the full confirmed
booking, including the normalized phone; this is the only API response that returns the full phone.
Limited to 5 requests per minute per client IP.

### `GET /bookings/{reference}`

Returns booking details and a masked phone (`******3210`); the reference alone does not disclose
the full phone.

### `POST /bookings/cancel`

Request body:

```json
{
  "booking_reference": "UD-XXXXXXXX",
  "customer_phone": "9876543210"
}
```

Both the reference and normalized phone are required. Only future confirmed bookings can be
cancelled. Repeated cancellation returns `409 ALREADY_CANCELLED`. Limited to 5 requests per minute
per client IP.

## Important error codes

| HTTP | Code | Meaning |
|---:|---|---|
| 403 | `HOLD_FORBIDDEN` | Hold token does not match |
| 404 | `NOT_FOUND` | Resource or booking details were not found |
| 409 | `TABLE_UNAVAILABLE` | Table was booked or held by another session |
| 409 | `ALREADY_CANCELLED` | Booking has already been cancelled |
| 409 | `HOLD_INVALID` | Hold is released, converted, or otherwise inactive |
| 410 | `HOLD_EXPIRED` | Hold expiry has passed |
| 422 | `BOOKING_IN_PAST` | Reservation has started or is no longer in the future |
| 422 | `INVALID_SLOT` | Slot is outside business hours or not on the configured increment |
| 422 | `INVALID_GUEST_COUNT` | Party size is outside active table capacity |
| 422 | `VALIDATION_ERROR` | Request shape or field validation failed |
| 429 | `RATE_LIMITED` | Request limit exceeded |
| 500 | `BOOKING_REFERENCE_ERROR` | A unique booking reference could not be generated after retries |
| 500 | `INTERNAL_ERROR` | Unexpected server failure; details are logged, request data is not |

Rate limiting is in-process and suitable only for the current single-process MVP deployment. Use a
shared limiter before scaling horizontally.

## Tests

The reservation tests require the configured dedicated PostgreSQL test database to have the
migration applied. They exercise hold token handling, availability state, phone normalization,
half-open booking intervals, cancellation, and simultaneous competing hold requests:

```powershell
python -m pytest -q tests
```
