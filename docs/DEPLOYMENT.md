# Production deployment guide

Target architecture: **GitHub Pages** frontend + **Render** FastAPI backend + **GitHub Actions** CI/CD and keep-alive.

This document records what was inspected, what changed, what still requires manual dashboard setup, and what was actually verified. No code was pushed and no cloud resources were created.

---

## A. Reference repository review

Repository: `https://github.com/mail2dinesh112/Wedding-Expense-Tracker` (default branch `main`, HEAD `99c86d5`; second branch `refactor`).

### Files inspected

- `.github/workflows/ci.yml`, `.github/workflows/deploy-frontend.yml` (both branches, full content)
- `frontend/vite.config.js`, `frontend/index.html`, `frontend/package.json`, `frontend/.env.example`
- `backend/render.yaml`, `backend/requirements.txt`, `backend/.env.example`
- `backend/app/main.py`, `backend/app/core/config.py`, `backend/app/api/health.py`
- `docs/DEPLOYMENT.md`, `README.md`, `backend/README.md`
- Complete recursive file trees for both branches plus full-text searches for `schedule`, `cron`, `*/14`, `curl`, `wget`, `ping`, `keep-alive`, `uptimerobot`, `betteruptime`, `setInterval`, `fetch(`, `httpx`, `requests.`, `https?://`

### GitHub Pages approach (reference)

- Workflow `Deploy frontend to GitHub Pages` on `push` to `main` with `paths: ['frontend/**', '.github/workflows/deploy-frontend.yml']` plus `workflow_dispatch`.
- Permissions `contents: read`, `pages: write`, `id-token: write`; `concurrency: { group: pages, cancel-in-progress: true }`.
- `actions/checkout@v4`, `actions/setup-node@v4` (`node-version: '20'`, `cache: npm`, `cache-dependency-path: frontend/package-lock.json`), `npm ci --include=optional`, `npm run build`.
- Production URL injected only on the build step from repository **variable** `VITE_API_URL`; `VITE_MOCK_MODE: 'false'` hardcoded. No secrets in the workflow.
- `actions/configure-pages@v5` → `actions/upload-pages-artifact@v3` with `path: frontend/dist` → deploy job using `actions/deploy-pages@v4` with `environment: github-pages` and `url: ${{ steps.deployment.outputs.page_url }}`.
- `frontend/vite.config.js` hardcodes `base: '/Wedding-Expense-Tracker/'`.
- No `404.html` and no SPA router — the reference frontend has no client-side routing, so no fallback was needed.

### Render approach (reference)

- `backend/render.yaml`: `type: web`, `runtime: python`, `rootDir: backend`, `plan: free`, `buildCommand: pip install -r requirements.txt`, `startCommand: uvicorn app.main:app --host 0.0.0.0 --port $PORT`, `healthCheckPath: /health`.
- Env vars: plain values for non-secrets, `sync: false` for secrets; `CORS_ORIGINS: https://mail2dinesh112.github.io`.
- CORS: `allow_origins` from config (`http://localhost:5173,https://mail2dinesh112.github.io` default, production override to the exact HTTPS origin), `allow_credentials=False`, methods `GET,POST,PUT,DELETE,OPTIONS`, headers `Authorization,Content-Type`. No `*`.
- Health: `GET /health` → `{"status": "ok"}`, always 200, no database check.
- No Python version pinned in Render config and no `runtime.txt` / `.python-version`; CI used Python 3.12.

### Health endpoint and periodic keep-alive (reference) — verified finding

**The reference repository contains no periodic keep-alive implementation.** There is no `schedule:` key, no cron expression, no `curl`/`wget` ping, no uptime-monitor configuration, no keep-alive script, and no ping-related secret or variable on either branch. The only health-related items are the FastAPI `/health` route, `healthCheckPath: /health` in `render.yaml`, a unit test, and a documentation note:

> "Render uses `/health` as the health check. On the free plan the service sleeps when idle, so the first request may take a few seconds."

That note describes the problem; it does not solve it. Render's own health check does not wake a spun-down free service (Render support confirms only an external request does). Therefore nothing from the reference could be reused for keep-alive, and a new mechanism was designed and explained below.

### Reused vs adapted

| Reused from reference | Adapted for this project |
| --- | --- |
| Pages workflow skeleton, action versions, permissions, artifact/deploy jobs, manual dispatch, path filter, repository variable for build-time URL | Node `24` (Vite 8 requires ≥22.12; project verified on 24.14) and plain `npm ci` with the existing `package-lock.json` v3 |
| Hardcoded project `base` matching the Pages project URL | `/3D-Restaurant-Table-Booking/`, plus router `basename` and a `404.html` SPA fallback (reference has no router) |
| Render Blueprint pattern with `rootDir`, `plan: free`, `$PORT`, `healthCheckPath` | Service name, `uvicorn api.common.router:app`, `PYTHON_VERSION`, this project's `APP_ENV`/`IS_SWAGGER_ENABLED`/`CORS_ALLOW_ORIGINS`/`DATABASE_*` names |
| Exact-origin CORS, no wildcard, no credentials | Methods/headers kept exactly as this app uses them: `GET,POST,DELETE,OPTIONS` and `Accept,Content-Type,X-Hold-Session` |
| `/health` path reused | Existing DB-aware endpoint reused as-is; no duplicate endpoint created |
| None for keep-alive | New scheduled GitHub Actions workflow (reference has none) |

---

## B. Current project changes

**Modified**

- `frontend/vite.config.ts` — added `base: '/3D-Restaurant-Table-Booking/'`.
- `frontend/src/routes/router.tsx` — added `basename: import.meta.env.BASE_URL` to `createBrowserRouter`; route table unchanged.
- `frontend/index.html` — added inline restoration of the deep link captured by `404.html`.
- `frontend/.env.example` — documented that production `VITE_API_BASE_URL` is injected by CI; local default unchanged.
- `backend/.env.example` — documented production values and that `DATABASE_*` come from the host secret store; no real values added.

**Added**

- `frontend/public/404.html` — GitHub Pages SPA fallback.
- `.github/workflows/deploy-frontend.yml` — Pages build/deploy workflow.
- `.github/workflows/keep-alive.yml` — scheduled external health ping.
- `backend/render.yaml` — Render Blueprint (no secrets committed).
- `docs/DEPLOYMENT.md` — this guide.

**Not changed**: application code, booking business logic, API routes/contracts, database schema/migrations, CORS implementation, health endpoint implementation, package dependencies, lockfiles.

---

## C. Deployment configuration

### Frontend — GitHub Pages

- Site URL: `https://mail2dinesh112.github.io/3D-Restaurant-Table-Booking/`
- Vite `base`: `/3D-Restaurant-Table-Booking/`
- Build: `npm ci` then `npm run build` (`tsc --noEmit && vite build`) in `frontend/`
- Artifact: `frontend/dist` (includes `index.html`, `404.html`, `assets/`)
- Workflow: `Deploy frontend to GitHub Pages` (`.github/workflows/deploy-frontend.yml`)
- Triggers: push to `main` touching `frontend/**` or the workflow file, plus `workflow_dispatch`
- Environment injection: `VITE_API_BASE_URL` from repository variable; `VITE_APP_ENV=production`
- SPA fallback: `404.html` stores the requested path in `sessionStorage` and redirects to the site root; `index.html` restores it with `history.replaceState` before React Router mounts. Router `basename` matches Vite's `BASE_URL`.

### Backend — Render

- Blueprint: `backend/render.yaml` (create the Blueprint from this path in the dashboard)
- Service: `restaurant-table-booking-api`, `runtime: python`, `plan: free`, `rootDir: backend`, `branch: main`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn api.common.router:app --host 0.0.0.0 --port $PORT`
- Health check path: `/health` → existing endpoint, HTTP 200 `{"status": "ok"}` when PostgreSQL is reachable, 503 `{"status": "unavailable"}` otherwise. No auth, no writes, no sensitive data.
- Python: `PYTHON_VERSION=3.12.11` (Render uses this variable or `.python-version`, not `runtime.txt`)
- CORS production origin: `https://mail2dinesh112.github.io` (exact origin, no path); development fallback `http://localhost:5173` remains in code and `.env.example`. No wildcard.

### Keep-alive

- Workflow: `Keep Render backend warm` (`.github/workflows/keep-alive.yml`)
- Trigger: `cron: '*/14 * * * *'` plus `workflow_dispatch`
- Target: `${{ vars.BACKEND_BASE_URL }}` with `/health` appended (variable, never hardcoded)
- Behaviour: 15-second `curl --max-time`, logs URL/status/body, fails on non-2xx, curl failure, empty/missing variable, or body not reporting `status: ok`.
- **Limitations**: best-effort only. GitHub Actions scheduled runs can be delayed or skipped under load; Render free instances can restart at any time; Render's internal health checks do not wake a spun-down instance; cold starts take about a minute. Keeping the service awake for the whole month consumes roughly 720–744 of the 750 monthly free instance hours (spun-down services consume none), so exhaustion is possible. A paid plan (`0.5c-512mb`, currently $7/month) is the only way to avoid spin-down deterministically. No third-party dependencies were added.

### Environment variables

**Frontend (build-time, public by design)**

| Variable | Local | Production | Source |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000` | `https://<service>.onrender.com` | GitHub Actions repository variable |
| `VITE_APP_ENV` | `development` | `production` | Workflow build step |
| `VITE_API_PREFIX` | `/` | `/` (default) | Existing env default |
| `VITE_API_HEALTH_PATH` | `/health` | `/health` (default) | Existing env default |
| `VITE_API_TIMEOUT_MS` | `5000` | `5000` (default) | Existing env default |
| `VITE_APP_NAME` | `Urban Dining` | default | Existing env default |

**Backend (runtime, from Render dashboard)**

| Variable | Production value | Secret? |
| --- | --- | --- |
| `APP_ENV` | `production` | No |
| `IS_SWAGGER_ENABLED` | `false` | No |
| `CORS_ALLOW_ORIGINS` | `https://mail2dinesh112.github.io` | No |
| `PYTHON_VERSION` | `3.12.11` | No |
| `DATABASE_NAME` | from existing PostgreSQL | Yes |
| `DATABASE_HOST` | from existing PostgreSQL | Yes |
| `DATABASE_PORT` | `5432` (override if needed) | No |
| `DATABASE_USER` | from existing PostgreSQL | Yes |
| `DATABASE_PASSWORD` | from existing PostgreSQL | Yes |
| `DATABASE_SSLMODE` | provider-specific (may be empty) | Provider-dependent |
| `DATABASE_CHANNEL_BINDING` | provider-specific (may be empty) | Provider-dependent |

`main.py`-only variables (`APP_HOST`, `APP_PORT`, `APP_RELOAD`, `FORWARDED_ALLOW_IPS`) are not needed because Render starts uvicorn directly and injects `PORT`. The code does **not** read `DATABASE_URL`; it builds the connection from the separate `DATABASE_*` values. No JWT/security secrets are currently read by the backend.

**GitHub Actions variables** (Actions → Secrets and variables → Variables, not secrets — these are public URLs):

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | `https://<service>.onrender.com` (origin only, no trailing slash or path) |
| `BACKEND_BASE_URL` | same origin (workflow appends `/health`) |

---

## D. Manual dashboard setup (not done automatically)

**GitHub repository settings**

1. **Settings → Pages → Build and deployment → Source:** select **GitHub Actions**. (The reference repo's documentation uses this setting; it cannot be verified or set from source files.)
2. **Settings → Secrets and variables → Actions → Variables tab:** create `VITE_API_BASE_URL` and `BACKEND_BASE_URL` as described above. No Actions secrets are required by these workflows.
3. Confirm Actions are allowed to create deployment environments / OIDC (`id-token: write` is in the workflow; repository-level "Allow GitHub Actions to create and approve pull requests" is unrelated).
4. Push the prepared files to `main` **or** run both workflows manually from the Actions tab. I did not push or trigger anything.

**Render dashboard**

1. **New → Blueprint →** point it at this repository, branch `main`, file path **`backend/render.yaml`** (it is not at the repo root).
2. When prompted, fill every `sync: false` variable from your **existing** PostgreSQL/Neon database. Do not create or switch to a different database unless you intend to migrate data. Do not commit these values.
3. Confirm the service's `Health Check Path` is `/health` and that `Start Command` binds to `0.0.0.0` with `$PORT`.
4. **Apply migrations manually before the first start** (the app refuses to boot if required tables are missing and never migrates automatically):
   - From a machine with `psql`/Alembic and network access to the same database: `cd backend && alembic upgrade head`
   - The head revision is `01`; it requires the `btree_gist` extension and seeds restaurant/scene data. This is forward-only and non-destructive, but **verify against a backup first**. Do not run downgrade or reset commands against production data.
5. Copy the service's `onrender.com` URL and use it for both GitHub variables.
6. Decide explicitly whether Free is acceptable. If you need deterministic availability, change the plan to a paid instance; the keep-alive workflow alone is not a guarantee.

**Production database**

- Reuse the existing PostgreSQL database. The local, git-ignored `backend/.env` contains live-looking Neon credentials; keep it out of Git and do not paste it into the frontend or GitHub variables.
- Verify TLS/SSL settings (`DATABASE_SSLMODE`, `DATABASE_CHANNEL_BINDING`) match the provider.
- Check connection limits: the engine opens up to 15 connections per process (`pool_size=10`, `max_overflow=5`).

---

## E. Verification results

**Executed locally**

| Check | Result |
| --- | --- |
| `npm run build` on Node `24.14.1` / npm `11.11.0` (typecheck + Vite build) | Passed |
| Built `dist/index.html` asset paths | Passed — `/3D-Restaurant-Table-Booking/assets/...` for JS and CSS |
| `404.html` emitted into `dist/` | Passed |
| `npm test` (Vitest) | Passed — 17 files, 42 tests |
| Build with `VITE_API_BASE_URL=https://test-api.onrender.com` | Passed — URL found in emitted JS bundle |
| YAML parse of `render.yaml` and both workflows (PyYAML) | Passed |
| Duplicate health endpoints / workflows | None — existing `/health` reused; no prior workflows existed |
| Secrets in committed files | None added; `.env` files remain git-ignored |

**Not executed (require deployment or authorization)**

- GitHub Actions runs (workflows were not pushed or triggered).
- Render service creation, build, start, and live `/health` response.
- Live database connectivity and migrations against the production database.
- CORS preflight from the deployed GitHub Pages origin.
- Full booking flow: load environment → availability → hold → guest details → confirm → reference → cancel.
- Manual execution of the scheduled keep-alive workflow against the deployed backend.
- Browser checks of deep-link refresh (`/explore`, `/cancel`, `/confirmation/<reference>`) on the live Pages site.

The SPA fallback logic is implemented and the build output was inspected, but live deep-link behaviour can only be confirmed after deployment. The known large-chunk warnings (574 KB and 979 KB raw) are pre-existing and do not fail the build.

---

## F. Deployment readiness checklist

| Item | Status |
| --- | --- |
| Frontend production build succeeds | Ready (locally verified) |
| Correct GitHub Pages base path | Ready (locally verified in `dist/index.html`) |
| CSS/JS assets and 3D content under sub-path | Ready for static assets; 3D geometry is procedural (no GLB/texture files exist) |
| SPA deep-link fallback | Implemented; requires live verification after deployment |
| No localhost URL in production build | Ready when `VITE_API_BASE_URL` variable is set; workflow fails the build if it is missing |
| Backend entry point and `$PORT` binding | Ready (`api.common.router:app`, `0.0.0.0`) |
| `/health` returns 200 without auth/writes | Ready (existing endpoint reused) |
| Render health check configured | Ready in blueprint; verify in dashboard |
| CORS exact production origin, no wildcard | Ready |
| Database architecture preserved, migrations manual | Ready; manual migration is a prerequisite |
| Secrets excluded from repo | Ready |
| Periodic keep-alive with variable-based URL | Ready; manual run and live verification pending |
| GitHub Pages source, Actions variables, Render Blueprint, DB credentials | **Pending manual dashboard setup** |
| Live end-to-end booking flow | **Not verified — deployment not performed** |

**Conclusion:** the repository is *configured and locally validated* for the target deployment, but it is **not deployed and not production-verified**. Complete section D, push the prepared files, then run the verification steps in section E before treating it as live.
