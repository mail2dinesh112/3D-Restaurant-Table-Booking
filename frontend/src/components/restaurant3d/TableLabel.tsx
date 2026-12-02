/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Projected DOM label for a restaurant table.
 */

import { TABLE_STATUS_STYLES } from '@/config/table-status'
import type { TableAvailabilityStatus } from '@/types/table'

// =========================================================
// TABLE LABEL
// =========================================================

interface TableLabelProps {
  tableId: string
  tableNumber: string
  capacity: number
  status: TableAvailabilityStatus
  selected: boolean
  onElement: (tableId: string, element: HTMLDivElement | null) => void
}

export function TableLabel({
  tableId,
  tableNumber,
  capacity,
  status,
  selected,
  onElement,
}: TableLabelProps) {
  const statusStyle = TABLE_STATUS_STYLES[status]

  return (
    <div
      ref={(element) => onElement(tableId, element)}
      data-selected={selected}
      data-table-id={tableId}
      aria-hidden="true"
      className={`pointer-events-none absolute left-0 top-0 flex min-w-[58px] -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-md border bg-[#242824]/90 px-2 py-1 text-center shadow-lg backdrop-blur-sm ${
        selected ? 'border-sky-300/70 shadow-sky-300/20' : 'border-[#EDE7DC]/20'
      }`}
      style={{ visibility: 'hidden' }}
    >
      <span className="text-[10px] font-semibold tracking-[0.08em] text-[#F5F0E7]">
        {tableNumber}
      </span>
      <span className="flex items-center gap-1 text-[8px] text-[#EDE7DC]/80">
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full"
          style={{ backgroundColor: statusStyle.color }}
        />
        {capacity} seats
      </span>
    </div>
  )
}
