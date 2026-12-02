/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Validated scene configuration and furniture placement helpers.
 */

import rawRestaurantLayout from '@/config/restaurantLayout.json'
import type { RestaurantPosition, RestaurantTable } from '@/schemas/restaurant-layout.schema'
import { restaurantLayoutSchema } from '@/schemas/restaurant-layout.schema'

// =========================================================
// VALIDATED CONFIGURATION
// =========================================================

export const restaurantLayout = restaurantLayoutSchema.parse(rawRestaurantLayout)

// =========================================================
// TABLE AND SEAT GEOMETRY
// =========================================================

export interface TableDimensions {
  width: number
  depth: number
  roundRadius?: number
}

export interface ChairPlacement {
  position: RestaurantPosition
  rotation: number
}

export function getTableDimensions(table: RestaurantTable): TableDimensions {
  if (table.shape === 'round') {
    return { width: 1.16, depth: 1.16, roundRadius: 0.58 }
  }

  if (table.shape === 'rectangle') {
    return { width: 1.72, depth: 1.02 }
  }

  return { width: 1.34, depth: 1.34 }
}

function rotateOffset(x: number, z: number, rotation: number): [number, number] {
  const cosine = Math.cos(rotation)
  const sine = Math.sin(rotation)

  return [x * cosine + z * sine, -x * sine + z * cosine]
}

export function getChairPlacements(table: RestaurantTable): ChairPlacement[] {
  const offsets: Array<[number, number, number]> =
    table.capacity === 2
      ? [
          [-1, 0, -Math.PI / 2],
          [1, 0, Math.PI / 2],
        ]
      : table.capacity === 4
        ? [
            [-1.02, -0.34, -Math.PI / 2],
            [-1.02, 0.34, -Math.PI / 2],
            [1.02, -0.34, Math.PI / 2],
            [1.02, 0.34, Math.PI / 2],
          ]
        : [
            [-0.82, -0.82, Math.PI],
            [0, -0.82, Math.PI],
            [0.82, -0.82, Math.PI],
            [-0.82, 0.82, 0],
            [0, 0.82, 0],
            [0.82, 0.82, 0],
          ]

  return offsets.map(([localX, localZ, localRotation]) => {
    const [offsetX, offsetZ] = rotateOffset(localX, localZ, table.rotation)

    return {
      position: [table.position[0] + offsetX, 0, table.position[2] + offsetZ],
      rotation: table.rotation + localRotation,
    }
  })
}
