/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Central status labels, colors and descriptions for table preview.
 */

import type { TableAvailabilityStatus, TableDisplayStatus } from '@/types/table'

// =========================================================
// STATUS PRESENTATION
// =========================================================

export const TABLE_STATUS_STYLES: Record<
  TableDisplayStatus,
  {
    label: string
    color: string
    badgeClassName: string
  }
> = {
  AVAILABLE: {
    label: 'Available',
    color: '#58c98b',
    badgeClassName: 'border-emerald-300/30 bg-emerald-400/10 text-emerald-200',
  },
  BOOKED: {
    label: 'Booked',
    color: '#e47b72',
    badgeClassName: 'border-rose-300/30 bg-rose-400/10 text-rose-200',
  },
  HELD: {
    label: 'Temporarily held',
    color: '#e8b44e',
    badgeClassName: 'border-amber-300/30 bg-amber-400/10 text-amber-100',
  },
  SELECTED: {
    label: 'Your hold',
    color: '#69b8ff',
    badgeClassName: 'border-sky-300/40 bg-sky-400/15 text-sky-100',
  },
  TOO_SMALL: {
    label: 'Too small',
    color: '#9a8f83',
    badgeClassName: 'border-stone-300/30 bg-stone-400/10 text-stone-200',
  },
  INACTIVE: {
    label: 'Unavailable',
    color: '#6f6862',
    badgeClassName: 'border-stone-400/20 bg-stone-500/10 text-stone-300',
  },
}

export const TABLE_STATUS_DESCRIPTIONS: Record<TableAvailabilityStatus, string> = {
  AVAILABLE: 'This table is available for the selected date and time.',
  BOOKED: 'This table is already booked for the selected time.',
  HELD: 'This table is temporarily held by another guest.',
  SELECTED: 'This table is held for your reservation.',
  TOO_SMALL: 'This table cannot accommodate the selected party size.',
  INACTIVE: 'This table is not currently available for reservations.',
}
