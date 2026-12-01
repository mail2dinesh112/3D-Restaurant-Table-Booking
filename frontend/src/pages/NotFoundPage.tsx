/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Fallback route for unknown paths.
 */

import { Link } from 'react-router-dom'

// =========================================================
// COMPONENT
// =========================================================

export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-sand-400">Error 404</p>

      <h1 className="font-display text-3xl text-sand-50">This table does not exist</h1>

      <p className="text-sm leading-relaxed text-sand-400">
        The page you requested is not part of the application.
      </p>

      <Link
        to="/"
        className="mt-2 rounded-lg border border-ink-600 bg-ink-800 px-4 py-2 text-sm font-medium text-sand-100 transition hover:border-ember-500/60 hover:text-sand-50"
      >
        Back to welcome
      </Link>
    </section>
  )
}
