/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : First-person collision and movement tests.
 */

import { describe, expect, it } from 'vitest'

import {
  isPositionBlocked,
  moveWithCollisions,
  type MovementBounds,
  type MovementCollider,
  restaurantColliders,
  restaurantMovementBounds,
} from '@/components/restaurant3d/restaurant-collisions'

// =========================================================
// MOVEMENT COLLISIONS
// =========================================================

const bounds: MovementBounds = {
  minX: -5,
  maxX: 5,
  minZ: -5,
  maxZ: 5,
}

const box: MovementCollider = {
  type: 'box',
  x: 0,
  z: 0,
  width: 2,
  depth: 2,
}

describe('first-person collision helpers', () => {
  it('blocks movement through a box collider', () => {
    const position = moveWithCollisions({ x: -2, z: 0 }, { x: 4, z: 0 }, [box], bounds, 0.28)

    expect(position.x).toBeLessThan(-1.28)
    expect(position.x).toBeGreaterThan(-1.5)
    expect(position.z).toBe(0)
    expect(isPositionBlocked(position, [box], bounds, 0.28)).toBe(false)
  })

  it('allows movement to slide along the edge of a collider', () => {
    const position = moveWithCollisions({ x: -2, z: 0 }, { x: 2, z: 0.6 }, [box], bounds, 0.28)

    expect(position.x).toBeLessThan(-1)
    expect(position.z).toBeGreaterThan(0.45)
    expect(isPositionBlocked(position, [box], bounds, 0.28)).toBe(false)
  })

  it('uses the rotated box footprint instead of its bounding circle', () => {
    const rotatedTable: MovementCollider = {
      type: 'box',
      x: 0,
      z: 0,
      width: 2,
      depth: 0.4,
      rotation: Math.PI / 4,
    }

    expect(isPositionBlocked({ x: 0, z: 0.5 }, [rotatedTable], bounds, 0.28)).toBe(true)
    expect(isPositionBlocked({ x: 0, z: 1.15 }, [rotatedTable], bounds, 0.28)).toBe(false)
  })

  it('keeps the expanded reception counter footprint blocked', () => {
    expect(
      isPositionBlocked({ x: -7.3, z: 7.5 }, restaurantColliders, restaurantMovementBounds),
    ).toBe(true)
  })

  it('blocks positions outside the room bounds', () => {
    expect(isPositionBlocked({ x: 5.1, z: 0 }, [], bounds)).toBe(true)
  })
})
