/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Accessible text badge for a table status.
 */

import { TABLE_STATUS_STYLES } from '@/config/table-status'
import type { TableDisplayStatus } from '@/types/table'

// =========================================================
// STATUS BADGE
// =========================================================

interface TableStatusBadgeProps {
  status: TableDisplayStatus
}

export function TableStatusBadge({ status }: TableStatusBadgeProps) {
  const style = TABLE_STATUS_STYLES[status]

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${style.badgeClassName}`}
    >
      <span
        aria-hidden="true"
        className="size-2 rounded-full"
        style={{ backgroundColor: style.color }}
      />
      {style.label}
    </span>
  )
}
