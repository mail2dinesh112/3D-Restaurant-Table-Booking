import type { RestaurantTable } from '@/schemas/restaurant-layout.schema'

/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Table identity and availability types used by the preview.
 */

export const TABLE_AVAILABILITY_STATUSES = [
  'AVAILABLE',
  'BOOKED',
  'HELD',
  'SELECTED',
  'TOO_SMALL',
  'INACTIVE',
] as const

export type TableAvailabilityStatus = (typeof TABLE_AVAILABILITY_STATUSES)[number]
export type TableDisplayStatus = TableAvailabilityStatus

export interface TableAvailability {
  tableId: string
  tableNumber: string
  status: TableAvailabilityStatus
}

export type RestaurantTableWithAvailability = RestaurantTable & {
  status: TableAvailabilityStatus
  isActive: boolean
  hold_id?: string
}
