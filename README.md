# 3D Restaurant Table Booking

Desktop-first reservation application. Guests explore the restaurant in 3D, check live table
availability, place a five-minute hold, confirm a booking, and cancel a future reservation.

| Area | Stack |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS, React Three Fiber |
| Client data | TanStack Query, Zustand, React Hook Form, Zod, Axios |
| API | FastAPI |
| Database | PostgreSQL, SQLAlchemy, Alembic |

## Repository layout

```text
.
├── backend/   # FastAPI API, reservation service, models, migrations and PostgreSQL tests
├── frontend/  # React application, 3D restaurant and browser tests
└── docs/      # API contract, PRD decisions and coding standards
```

## Prerequisites

- Node.js 22.12+ (or 24+) and npm 10+
- Python with the versions supported by the pinned backend dependencies
- PostgreSQL with the `btree_gist` extension available to the migration role

## Backend setup

From `backend/`, create a private `.env` based on the safe example and set credentials for a
dedicated local or non-production PostgreSQL database:

```powershell
Copy-Item .env.example .env
python -m pip install -r requirements-dev.txt
python -m alembic upgrade head
python main.py
```

The API listens on `http://localhost:8000` by default. Local Swagger is available at
`http://localhost:8000/api/docs`; it is disabled by default outside development. The operational
`GET /health` endpoint checks database connectivity and returns no connection details.

Backend tests exercise real PostgreSQL transactions and concurrency. They create and cancel test
reservations; **never point them at production or customer data**:

```powershell
python -m pytest -q
```

Apply migrations explicitly before starting the API. Application startup verifies that the
reservation tables exist, but never migrates the database automatically. Do not use the initial
migration's downgrade as routine cleanup: it drops the reservation tables and their data.

## Frontend setup

From `frontend/`:

```powershell
Copy-Item .env.example .env
npm ci
npm run dev
```

Open `http://localhost:5173`. To validate before release:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm audit
```

`frontend/.env.example` documents the frontend variables. `VITE_*` values are public build-time
configuration; never put credentials or tokens in them. The default API prefix is `/` and the
connection check uses `/health`.

## Production configuration

The prepared target is GitHub Pages (frontend) plus Render (backend), with GitHub Actions for build,
deployment and a best-effort keep-alive ping. Every step that must still be performed in a dashboard
is documented in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Nothing is deployed automatically by
editing files alone. Before deployment:

- Set `APP_ENV=production`, `APP_RELOAD=false`, and `IS_SWAGGER_ENABLED=false`.
- Set `APP_HOST` for the chosen runtime. If a reverse proxy is used, set
  `FORWARDED_ALLOW_IPS` to its exact trusted IPs; never use `*`.
- Set `CORS_ALLOW_ORIGINS` to the exact HTTPS frontend origin(s); wildcard origins are rejected.
- Configure PostgreSQL credentials and TLS settings through the hosting secret store.
- Build the frontend with its production `VITE_API_BASE_URL` using HTTPS.
- Apply and verify Alembic migrations before starting the API.
- Ensure database connection limits account for each application process (15 pooled connections
  per process by default).

## Current limitations

- Rate limiting is in-process; it is not shared across multiple workers or instances.
- Bookings are anonymous and cancellation requires the booking reference and matching phone; no
  OTP, customer accounts, payments, or notifications are included.
- The 3D dining room requires WebGL and targets desktop browsers.
- Production hosting, TLS termination, secrets management, backups, and monitoring must be
  configured by the deployment environment.

## Phase 6 release-readiness status

The application hardening and automated checks have passed against the dedicated non-production
PostgreSQL database: 10 backend tests, 30 frontend tests, lint, type checking, production build,
dependency audits, and migration status (`01 (head)`). The backend health endpoint also returned
`{"status":"ok"}`. The browser booking journey also passed: a hold was created, the confirmation
lookup succeeded, cancellation returned success, and PostgreSQL showed a cancelled booking with no
active hold remaining. No production deployment has been performed.

Backend tests report one upstream warning from AnyIO's pytest compatibility import. The frontend
build emits large-chunk warnings (568 KB and 982 KB raw; 179 KB and 260 KB gzip), and the browser
has reported a Three.js `Clock` deprecation warning.

Treat production deployment as **not yet validated** until the deployment environment supplies
exact HTTPS CORS origins, trusted proxy IPs, production database secrets/TLS, backups, monitoring,
and a shared rate-limit strategy if running multiple workers.

## Documentation

- [Production deployment guide](docs/DEPLOYMENT.md)
- [Frontend setup and architecture](frontend/README.md)
- [Reservation API contract](docs/PHASE-4-API.md)
- [PRD amendments and resolved decisions](docs/PRD-AMENDMENTS.md)
- [Coding standards](docs/CODING-STANDARDS.md)
