/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Scene configuration validation tests.
 */

import { describe, expect, it } from 'vitest'

import {
  getChairPlacements,
  getTableDimensions,
  restaurantLayout,
} from '@/config/restaurant-layout'
import { restaurantLayoutSchema } from '@/schemas/restaurant-layout.schema'

// =========================================================
// LAYOUT VALIDATION
// =========================================================

describe('restaurant layout', () => {
  it('contains 15–20 tables with stable unique UUIDs and table numbers', () => {
    const ids = restaurantLayout.tables.map((table) => table.id)
    const tableNumbers = restaurantLayout.tables.map((table) => table.tableNumber)
    const capacities = restaurantLayout.tables.map((table) => table.capacity).sort()

    expect(restaurantLayout.tables).toHaveLength(18)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(tableNumbers).size).toBe(tableNumbers.length)
    expect(capacities).toEqual([2, 2, 2, 2, 2, 2, 4, 4, 4, 4, 4, 4, 4, 6, 6, 6, 6, 6])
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

  it('keeps the configured seating count and clear chair spacing between tables', () => {
    const chairs = restaurantLayout.tables.flatMap((table) =>
      getChairPlacements(table).map((chair) => ({
        tableNumber: table.tableNumber,
        position: chair.position,
      })),
    )

    restaurantLayout.tables.forEach((table) => {
      expect(getChairPlacements(table)).toHaveLength(table.capacity)
    })

    chairs.forEach((chair, index) => {
      chairs.slice(index + 1).forEach((otherChair) => {
        if (chair.tableNumber === otherChair.tableNumber) {
          return
        }

        const distance = Math.hypot(
          chair.position[0] - otherChair.position[0],
          chair.position[2] - otherChair.position[2],
        )

        expect(distance).toBeGreaterThanOrEqual(0.68)
      })
    })
  })

  it('keeps table footprints separated with the revised floor spacing', () => {
    restaurantLayout.tables.forEach((table, index) => {
      const dimensions = getTableDimensions(table)
      const tableRadius =
        dimensions.roundRadius ?? Math.hypot(dimensions.width / 2, dimensions.depth / 2)

      restaurantLayout.tables.slice(index + 1).forEach((otherTable) => {
        const otherDimensions = getTableDimensions(otherTable)
        const otherRadius =
          otherDimensions.roundRadius ??
          Math.hypot(otherDimensions.width / 2, otherDimensions.depth / 2)
        const distance = Math.hypot(
          table.position[0] - otherTable.position[0],
          table.position[2] - otherTable.position[2],
        )

        expect(distance).toBeGreaterThan(tableRadius + otherRadius)
      })
    })
  })
})
