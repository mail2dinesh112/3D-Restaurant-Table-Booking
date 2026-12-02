/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Collision safety tests for table focus camera routes.
 */

import { describe, expect, it } from 'vitest'

import {
  isPositionBlocked,
  PLAYER_RADIUS,
  restaurantColliders,
  restaurantMovementBounds,
} from '@/components/restaurant3d/restaurant-collisions'
import { findSafeFocusRoute, findSafeRouteToPosition } from '@/components/restaurant3d/camera-focus'
import { restaurantLayout } from '@/config/restaurant-layout'

// =========================================================
// SAFE CAMERA ROUTES
// =========================================================

function expectRouteClear(points: Array<{ x: number; z: number }>) {
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1]
    const end = points[index]

    if (!start || !end) {
      throw new Error('Expected adjacent route points.')
    }

    const distance = Math.hypot(end.x - start.x, end.z - start.z)
    const samples = Math.ceil(distance / 0.1)

    for (let sample = 0; sample <= samples; sample += 1) {
      const progress = samples === 0 ? 0 : sample / samples
      expect(
        isPositionBlocked(
          {
            x: start.x + (end.x - start.x) * progress,
            z: start.z + (end.z - start.z) * progress,
          },
          restaurantColliders,
          restaurantMovementBounds,
          PLAYER_RADIUS,
        ),
      ).toBe(false)
    }
  }
}

describe('camera focus routes', () => {
  it('keeps the entrance aisle, seating gaps and reception approach reachable', () => {
    const entrance = { x: 0, z: restaurantLayout.scene.camera.startPosition[2] }
    const checkpoints = [
      { x: 0, z: -7.5 },
      { x: -4.4, z: -4.8 },
      { x: -5.4, z: -4.8 },
      { x: -6.6, z: -6.4 },
      { x: -2, z: 0 },
      { x: -10.7, z: 0 },
      { x: -10.7, z: -6 },
      { x: 10.7, z: 0 },
      { x: 10.7, z: 6 },
      { x: -7, z: 7.5 },
    ]

    checkpoints.forEach((checkpoint) => {
      const route = findSafeRouteToPosition(entrance, checkpoint)

      expect(route, `expected a route to ${checkpoint.x}, ${checkpoint.z}`).not.toBeNull()
      expectRouteClear(route?.points ?? [])
    })
  })

  it('finds collision-free viewing routes to every configured table', () => {
    const start = { x: 0, z: restaurantLayout.scene.camera.startPosition[2] }

    restaurantLayout.tables.forEach((table) => {
      const route = findSafeFocusRoute(start, {
        x: table.position[0],
        z: table.position[2],
      })

      expect(route, `expected a route to ${table.tableNumber}`).not.toBeNull()
      expect(route?.length).toBeGreaterThan(0)
      expectRouteClear(route?.points ?? [])
    })
  })

  it('keeps the selected table at a comfortable viewing distance', () => {
    const start = { x: 0, z: restaurantLayout.scene.camera.startPosition[2] }

    restaurantLayout.tables.forEach((table) => {
      const route = findSafeFocusRoute(start, {
        x: table.position[0],
        z: table.position[2],
      })
      const destination = route?.points.at(-1)

      if (!destination) {
        throw new Error(`Expected a focus destination for ${table.tableNumber}.`)
      }

      const distance = Math.hypot(
        destination.x - table.position[0],
        destination.z - table.position[2],
      )

      expect(distance).toBeGreaterThanOrEqual(2.79)
      expect(distance).toBeLessThanOrEqual(3.61)
    })
  })

  it('returns to the saved exploration location without crossing furniture', () => {
    const savedLocation = {
      x: restaurantLayout.scene.camera.startPosition[0],
      z: restaurantLayout.scene.camera.startPosition[2],
    }
    const table = restaurantLayout.tables.at(-1)
    if (!table) {
      throw new Error('Expected the restaurant layout to contain a table.')
    }

    const focusRoute = findSafeFocusRoute(savedLocation, {
      x: table.position[0],
      z: table.position[2],
    })
    const current = focusRoute?.points.at(-1)
    if (!current) {
      throw new Error('Expected a safe focus route.')
    }

    const destination = {
      x: restaurantLayout.scene.camera.startPosition[0],
      z: restaurantLayout.scene.camera.startPosition[2],
    }
    const route = findSafeRouteToPosition(current, destination)

    expect(route).not.toBeNull()
    expectRouteClear(route?.points ?? [])
    expect(route?.points.at(-1)).toEqual(destination)
  })
})
