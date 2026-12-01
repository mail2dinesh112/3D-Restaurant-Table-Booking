/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Development card showing live backend connectivity.
 */

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'
import { useApiConnection } from '@/hooks/useApiConnection'
import type { ApiConnectionStatus } from '@/types/api'

// =========================================================
// PRESENTATION MAPS
// =========================================================

const STATUS_LABELS: Record<ApiConnectionStatus, string> = {
  loading: 'Checking backend',
  connected: 'Backend connected',
  unavailable: 'Backend unavailable',
}

const STATUS_TONES: Record<ApiConnectionStatus, StatusTone> = {
  loading: 'loading',
  connected: 'success',
  unavailable: 'danger',
}

function formatCheckedAt(value: string | undefined): string {
  if (!value) {
    return '—'
  }

  const parsed = new Date(value)

  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleTimeString()
}

// =========================================================
// COMPONENT
// =========================================================

export function ConnectionStatusCard() {
  const { status, result, baseUrl, isFetching, isUsingOverride, refetch } = useApiConnection()

  return (
    <section
      aria-labelledby="connection-heading"
      className="flex flex-col gap-5 rounded-2xl border border-ink-700 bg-ink-900/70 p-6 shadow-xl shadow-black/30"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="connection-heading" className="font-display text-xl text-sand-50">
          Backend connection
        </h2>

        <div role="status" aria-live="polite">
          <StatusBadge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</StatusBadge>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-[9rem_1fr]">
        <dt className="text-sand-400">Base URL</dt>
        <dd className="break-all font-mono text-xs text-sand-100 sm:text-sm">{baseUrl}</dd>

        <dt className="text-sand-400">Probe path</dt>
        <dd className="break-all font-mono text-xs text-sand-100 sm:text-sm">
          {result?.probePath ?? '—'}
        </dd>

        <dt className="text-sand-400">HTTP status</dt>
        <dd className="font-mono text-xs text-sand-100 sm:text-sm">{result?.httpStatus ?? '—'}</dd>

        <dt className="text-sand-400">Latency</dt>
        <dd className="font-mono text-xs text-sand-100 sm:text-sm">
          {result ? `${result.latencyMs} ms` : '—'}
        </dd>

        <dt className="text-sand-400">Last checked</dt>
        <dd className="font-mono text-xs text-sand-100 sm:text-sm">
          {formatCheckedAt(result?.checkedAt)}
        </dd>
      </dl>

      {status === 'unavailable' && result?.message ? (
        <p className="rounded-xl border border-rust-400/30 bg-rust-400/10 px-4 py-3 text-sm text-rust-400">
          {result.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={refetch}
          disabled={isFetching}
          className="rounded-lg border border-ink-600 bg-ink-800 px-4 py-2 text-sm font-medium text-sand-100 transition hover:border-ember-500/60 hover:text-sand-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isFetching ? 'Checking…' : 'Check again'}
        </button>

        {isUsingOverride ? (
          <span className="rounded-full border border-ember-500/40 bg-ember-500/10 px-3 py-1 text-xs text-ember-400">
            Using local override
          </span>
        ) : null}
      </div>

      <p className="text-xs leading-relaxed text-sand-400">
        The existing API has no health route, so Swagger&apos;s OpenAPI document is probed. Set{' '}
        <code className="rounded bg-ink-800 px-1 py-0.5 font-mono text-[11px] text-sand-200">
          VITE_API_HEALTH_PATH
        </code>{' '}
        to switch probes once a <code className="font-mono text-[11px]">/api/health</code> endpoint is
        approved.
      </p>
    </section>
  )
}
