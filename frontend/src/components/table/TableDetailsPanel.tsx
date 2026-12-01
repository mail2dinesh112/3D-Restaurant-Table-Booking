/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Non-modal right-side details panel for a selected table.
 */

import type { ReactNode } from 'react'

import { TABLE_STATUS_DESCRIPTIONS, TABLE_STATUS_STYLES } from '@/config/table-status'
import { TableStatusBadge } from '@/components/table/TableStatusBadge'
import type { RestaurantTable } from '@/schemas/restaurant-layout.schema'
import type { TableAvailabilityStatus } from '@/types/table'

// =========================================================
// DETAILS PANEL
// =========================================================

interface TableDetailsPanelProps {
  table: RestaurantTable | null
  availability: TableAvailabilityStatus | null
  focusError: string | null
  children?: ReactNode
  onClose: () => void
}

export function TableDetailsPanel({
  table,
  availability,
  focusError,
  children,
  onClose,
}: TableDetailsPanelProps) {
  const isOpen = table !== null && availability !== null

  return (
    <aside
      aria-hidden={!isOpen}
      aria-labelledby="table-details-heading"
      aria-live="polite"
      className={`fixed inset-y-0 right-0 z-30 flex w-full max-w-[390px] flex-col border-l border-white/10 bg-[#18130f]/95 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen
          ? 'pointer-events-auto translate-x-0 opacity-100'
          : 'pointer-events-none translate-x-full opacity-0'
      }`}
      inert={!isOpen}
    >
      {table && availability ? (
        <>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#dda86a]">
                Reservation details
              </p>
              <h2 id="table-details-heading" className="font-display text-3xl text-[#f5ecdf]">
                Table {table.tableNumber}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close table details"
              className="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/5 text-xl text-white/80 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
            >
              ×
            </button>
          </div>

          <div className="mt-8 flex flex-col gap-6">
            <TableStatusBadge status={availability} />

            <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-3 border-y border-white/10 py-5">
              <dt className="text-sm text-white/55">Seating</dt>
              <dd className="text-right text-base font-medium text-[#f5ecdf]">
                {table.capacity} seats
              </dd>
              <dt className="text-sm text-white/55">Table ID</dt>
              <dd className="break-all text-right font-mono text-[10px] text-white/65">
                {table.id}
              </dd>
              <dt className="text-sm text-white/55">Status</dt>
              <dd className="text-right text-sm text-[#f5ecdf]">
                {TABLE_STATUS_STYLES[availability].label}
              </dd>
            </dl>

            <p className="text-sm leading-relaxed text-white/70">
              {TABLE_STATUS_DESCRIPTIONS[availability]}
            </p>

            {focusError ? (
              <p
                role="status"
                className="rounded-lg border border-amber-300/20 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-100"
              >
                {focusError}
              </p>
            ) : null}
            {children}
          </div>

          <p className="mt-auto border-t border-white/10 pt-5 text-[11px] leading-relaxed text-white/45">
            Availability applies to the selected date, time and party size.
          </p>
        </>
      ) : (
        <h2 id="table-details-heading" className="sr-only">
          Table details
        </h2>
      )}
    </aside>
  )
}
