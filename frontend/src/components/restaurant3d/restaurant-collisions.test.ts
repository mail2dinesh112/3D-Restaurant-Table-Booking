/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : First-person collision and movement tests.
 */

import { describe, expect, it } from 'vitest'

import {
  isPositionBlocked,
  moveWithCollisions,
  type MovementBounds,
  type MovementCollider,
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
    expect(moveWithCollisions({ x: -2, z: 0 }, { x: 1.5, z: 0 }, [box], bounds, 0.28)).toEqual({
      x: -2,
      z: 0,
    })
  })

  it('allows movement to slide along the edge of a collider', () => {
    expect(moveWithCollisions({ x: -1.5, z: -1.5 }, { x: 1, z: 1 }, [box], bounds, 0.28)).toEqual({
      x: -0.5,
      z: -1.5,
    })
  })

  it('blocks positions outside the room bounds', () => {
    expect(isPositionBlocked({ x: 5.1, z: 0 }, [], bounds)).toBe(true)
  })
})
