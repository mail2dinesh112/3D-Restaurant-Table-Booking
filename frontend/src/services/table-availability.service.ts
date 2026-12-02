/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Live table availability data access.
 */

import { restaurantLayout } from '@/config/restaurant-layout'
import { getAvailability } from '@/services/reservation-api'
import type { AvailabilityRequest } from '@/services/reservation-api'

const layoutTablesById = new Map(restaurantLayout.tables.map((table) => [table.id, table]))

export async function getTableAvailability(request: AvailabilityRequest) {
  const availability = await getAvailability(request)

  return {
    ...availability,
    tables: availability.tables.map((table) => {
      const layoutTable = layoutTablesById.get(table.id)

      return layoutTable
        ? { ...table, position: layoutTable.position, rotation: layoutTable.rotation }
        : table
    }),
  }
}
