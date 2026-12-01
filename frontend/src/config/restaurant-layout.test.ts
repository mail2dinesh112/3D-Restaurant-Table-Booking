/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Scene configuration validation tests.
 */

import { describe, expect, it } from 'vitest'

import { restaurantLayout } from '@/config/restaurant-layout'
import { restaurantLayoutSchema } from '@/schemas/restaurant-layout.schema'

// =========================================================
// LAYOUT VALIDATION
// =========================================================

describe('restaurant layout', () => {
  it('contains 15–20 tables with stable unique UUIDs and table numbers', () => {
    const ids = restaurantLayout.tables.map((table) => table.id)
    const tableNumbers = restaurantLayout.tables.map((table) => table.tableNumber)

    expect(restaurantLayout.tables).toHaveLength(18)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(tableNumbers).size).toBe(tableNumbers.length)
    expect(restaurantLayoutSchema.safeParse(restaurantLayout).success).toBe(true)
  })

  it('rejects duplicate human-readable table numbers', () => {
    const firstTable = restaurantLayout.tables.at(0)

    if (!firstTable) {
      throw new Error('Expected the restaurant layout to contain a table.')
    }

    const layoutWithDuplicate = {
      ...restaurantLayout,
      tables: restaurantLayout.tables.map((table, index) =>
        index === 1 ? { ...table, tableNumber: firstTable.tableNumber } : table,
      ),
    }

    expect(restaurantLayoutSchema.safeParse(layoutWithDuplicate).success).toBe(false)
  })
})
