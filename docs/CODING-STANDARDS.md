# Coding Standards

Derived from the existing backend house style (`backend/api/categories/category.py` in the
reference service) and applied consistently across this repository.

---

## 1. File Header

Every source file starts with an authorship header. Python uses a block comment; TypeScript/TSX
uses the JSDoc equivalent with the same fields and order.

**Python**

```python
################################################
# Author                : DINESHKUMAR A
# Created Date          : 01st DEC, 2026
# Last Date Modified    : 01st DEC, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : Booking availability service
################################################
```

**TypeScript**

```ts
/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Booking availability service
 */
```

`Last Date Modified` and `Last Modified By` are updated whenever the file changes materially.

---

## 2. Section Separation

Group related code with the same banner style used in the backend. One blank line above and below
the banner, two blank lines between top-level declarations.

```python
# =========================================================
# AVAILABILITY CALCULATION
# =========================================================
```

```ts
// =========================================================
// AVAILABILITY CALCULATION
// =========================================================
```

---

## 3. Backend (FastAPI) Conventions

1. One router module per resource: `app/api/<resource>/<resource>.py`.
2. Router declares its own `prefix` and `tags`; the module is mounted in `api/common/router.py`.
3. Request bodies are Pydantic `BaseModel` classes named `<Action>RequestModel`.
4. Handlers return `JSONResponse(status_code=..., content={"message": ..., "data": ...})`.
5. Do not wrap every handler in a broad `except Exception`. Let request-scoped sessions close in
   their dependency and transactions roll back through their context manager. Expected failures
   raise `APIError`; the centralized handler logs unexpected failures and returns a generic `500`.
6. Access validation precedes mutation. `403` for cross-tenant access.
7. Soft delete (`is_active = False`) instead of row deletion for reference data.
8. No ORM object is returned directly — responses are explicit dictionaries.
9. Errors add a stable `code` field (`D-20` / `D-21` in `docs/PRD-AMENDMENTS.md`).
10. Customer phone numbers are never logged in plaintext.

---

## 4. Frontend (React + TypeScript) Conventions

1. **Strict TypeScript.** No `any`. Use `unknown` at boundaries and narrow explicitly.
2. **Import order:** external packages → `@/` aliases → relative imports → styles.
3. **No business logic in components.** Parsing, normalisation and error mapping live in
   `services/`; schemas live in `schemas/`; server state lives in TanStack Query hooks.
4. **State ownership:** TanStack Query = server state, Zustand = UI/interaction state,
   React Hook Form = form state. Never duplicate the same state in two of them.
5. **Every network boundary is typed.** Request and response types live in `src/types/`.
6. **Environment access** happens only in `src/config/env.ts`. No `import.meta.env` elsewhere.
7. **No secrets** in the frontend bundle. `VITE_*` values are public by definition.
8. **Accessibility:** interactive elements are real `<button>`/`<a>` elements, status messages use
   `role="status"` / `aria-live`, and colour is never the only signal.
9. **File naming:** components `PascalCase.tsx`; hooks `useThing.ts`; services `thing.service.ts`;
   schemas `thing.schema.ts`; types `thing.ts`.
10. **3D isolation:** nothing under `src/three/` imports booking UI, and nothing under
    `src/components/booking/` imports Three.js.

---

## 5. Quality Gates

All of the following must pass before a phase is reported complete:

| Command | Scope |
|---|---|
| `npm run typecheck` | TypeScript strict, no emit |
| `npm run lint` | ESLint flat config, zero warnings |
| `npm run test` | Vitest |
| `npm run build` | Production bundle |

Backend additions must additionally pass `python -m compileall -q main.py api migrations tests`
from `backend/` and, from Phase 4, `python -m pytest -q`.
