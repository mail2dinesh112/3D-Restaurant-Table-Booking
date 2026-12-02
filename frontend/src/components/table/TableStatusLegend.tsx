/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Color and text legend for restaurant table statuses.
 */

import { TABLE_STATUS_STYLES } from '@/config/table-status'
import type { TableDisplayStatus } from '@/types/table'

// =========================================================
// STATUS LEGEND
// =========================================================

const LEGEND_STATUSES: TableDisplayStatus[] = ['AVAILABLE', 'BOOKED', 'HELD', 'SELECTED']

export function TableStatusLegend() {
  return (
    <aside
      aria-label="Table availability legend"
      className="pointer-events-none absolute bottom-24 left-5 z-20 hidden rounded-xl border border-[#EDE7DC]/15 bg-[#242824]/85 p-3 shadow-lg backdrop-blur-md sm:block"
    >
      <p className="mb-2 text-[10px] uppercase tracking-[0.16em] text-[#A68B59]">
        Live availability
      </p>
      <ul className="flex flex-col gap-1.5">
        {LEGEND_STATUSES.map((status) => {
          const style = TABLE_STATUS_STYLES[status]

          return (
            <li key={status} className="flex items-center gap-2 text-[11px] text-[#F5F0E7]/85">
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ backgroundColor: style.color }}
              />
              {status === 'SELECTED' ? 'Selected / your hold' : style.label}
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
