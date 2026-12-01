/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Status pill used for connection and availability labels.
 */

import type { ReactNode } from 'react'

export type StatusTone = 'loading' | 'success' | 'danger' | 'neutral'

interface StatusBadgeProps {
  tone: StatusTone
  children: ReactNode
}

// =========================================================
// STYLES
// =========================================================

const TONE_STYLES: Record<StatusTone, { container: string; dot: string }> = {
  loading: {
    container: 'border-sand-400/40 bg-sand-400/10 text-sand-200',
    dot: 'bg-sand-400 animate-pulse',
  },
  success: {
    container: 'border-moss-400/40 bg-moss-400/10 text-moss-400',
    dot: 'bg-moss-400',
  },
  danger: {
    container: 'border-rust-400/40 bg-rust-400/10 text-rust-400',
    dot: 'bg-rust-400',
  },
  neutral: {
    container: 'border-ink-600 bg-ink-800 text-sand-200',
    dot: 'bg-sand-400',
  },
}

// =========================================================
// COMPONENT
// =========================================================

export function StatusBadge({ tone, children }: StatusBadgeProps) {
  const styles = TONE_STYLES[tone]

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium tracking-wide ${styles.container}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${styles.dot}`} />
      {children}
    </span>
  )
}
