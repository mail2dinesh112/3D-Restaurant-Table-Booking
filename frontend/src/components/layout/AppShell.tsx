/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Application shell (header, content region, footer).
 */

import { Link, Outlet } from 'react-router-dom'

import { env } from '@/config/env'

// =========================================================
// COMPONENT
// =========================================================

export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-ink-800 bg-ink-950/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <Link to="/" className="group flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 place-items-center rounded-full border border-ember-500/40 bg-ember-500/10 font-display text-sm text-ember-400"
            >
              UD
            </span>

            <span className="flex flex-col leading-tight">
              <span className="font-display text-lg text-sand-50 group-hover:text-sand-100">
                {env.VITE_APP_NAME}
              </span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-sand-400">
                3D table booking
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              to="/cancel"
              className="hidden text-xs text-sand-400 underline underline-offset-4 transition hover:text-sand-100 sm:inline"
            >
              Cancel booking
            </Link>
            <span className="rounded-full border border-ink-700 bg-ink-900 px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-sand-400">
              Phase 5 · Guest booking
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-ink-800 px-6 py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 text-xs text-sand-400">
          <span>{env.VITE_APP_NAME} · Interactive 3D dining reservations</span>
          <span className="font-mono uppercase tracking-[0.12em]">{env.VITE_APP_ENV} build</span>
        </div>
      </footer>
    </div>
  )
}
