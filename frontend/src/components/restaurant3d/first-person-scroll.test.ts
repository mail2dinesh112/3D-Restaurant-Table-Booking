/**
 * Author                : DINESHKUMAR A
 * Created Date          : 02nd DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Tests for bounded first-person wheel movement.
 */

import { describe, expect, it } from 'vitest'

import {
  createScrollMovementState,
  FIRST_PERSON_MOVEMENT_CONFIG,
  queueWheelMovement,
  stepScrollMovement,
} from '@/components/restaurant3d/first-person-scroll'
import {
  moveWithCollisions,
  type MovementCollider,
} from '@/components/restaurant3d/restaurant-collisions'

describe('first-person scroll movement', () => {
  it('maps wheel direction to forward and backward movement', () => {
    const state = createScrollMovementState()

    queueWheelMovement(state, -100, 0, 600)
    expect(state.remainingDistance).toBeGreaterThan(0)

    queueWheelMovement(state, 200, 0, 600)
    expect(state.remainingDistance).toBeLessThan(0)
  })

  it('normalizes line-based input and caps accumulated movement', () => {
    const state = createScrollMovementState()

    queueWheelMovement(state, -1, 1, 600)
    expect(state.remainingDistance).toBeCloseTo(
      FIRST_PERSON_MOVEMENT_CONFIG.wheelLineHeight * FIRST_PERSON_MOVEMENT_CONFIG.scrollSensitivity,
    )

    queueWheelMovement(state, -10_000, 0, 600)
    expect(state.remainingDistance).toBe(FIRST_PERSON_MOVEMENT_CONFIG.scrollMaximumDistance)
  })

  it('moves smoothly without exceeding the target distance or configured speed', () => {
    for (const framesPerSecond of [30, 60, 120]) {
      const state = createScrollMovementState()
      queueWheelMovement(state, -120, 0, 600)
      const targetDistance = state.remainingDistance
      let totalMovement = 0

      for (let frame = 0; frame < framesPerSecond * 2 && state.remainingDistance > 0; frame += 1) {
        const movement = stepScrollMovement(state, 1 / framesPerSecond)
        totalMovement += movement

        expect(Math.abs(movement)).toBeLessThanOrEqual(
          FIRST_PERSON_MOVEMENT_CONFIG.scrollMaximumSpeed / framesPerSecond,
        )
      }

      expect(totalMovement).toBeCloseTo(targetDistance)
      expect(stepScrollMovement(state, 1 / framesPerSecond)).toBe(0)
    }
  })

  it('keeps queued scroll movement within the existing collision system', () => {
    const state = createScrollMovementState()
    const wall: MovementCollider = {
      type: 'box',
      x: 0,
      z: 0,
      width: 4,
      depth: 0.4,
    }
    const bounds = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 }
    let position = { x: 0, z: 2 }

    queueWheelMovement(state, -1_000, 0, 600)

    for (let frame = 0; frame < 120 && state.remainingDistance > 0; frame += 1) {
      const movement = stepScrollMovement(state, 1 / 60)
      position = moveWithCollisions(position, { x: 0, z: -movement }, [wall], bounds)
    }

    expect(position.z).toBeGreaterThan(0.47)
    expect(position.z).toBeLessThanOrEqual(2)
  })
})
