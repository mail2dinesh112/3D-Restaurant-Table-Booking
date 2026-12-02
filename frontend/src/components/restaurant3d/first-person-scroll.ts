/**
 * Author                : DINESHKUMAR A
 * Created Date          : 02nd DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Bounded, frame-rate-independent first-person scroll movement.
 */

export const FIRST_PERSON_MOVEMENT_CONFIG = {
  keyboardSpeed: 3.1,
  maximumMovementSpeed: 3.1,
  scrollSensitivity: 0.0022,
  scrollMaximumSpeed: 2.2,
  scrollMaximumDistance: 1.5,
  scrollSmoothing: 12,
  scrollBraking: 8,
  wheelLineHeight: 16,
} as const

export interface ScrollMovementState {
  remainingDistance: number
  velocity: number
}

export function createScrollMovementState(): ScrollMovementState {
  return { remainingDistance: 0, velocity: 0 }
}

export function queueWheelMovement(
  state: ScrollMovementState,
  deltaY: number,
  deltaMode: number,
  viewportHeight: number,
) {
  if (!Number.isFinite(deltaY)) {
    return
  }

  const unitScale =
    deltaMode === 1
      ? FIRST_PERSON_MOVEMENT_CONFIG.wheelLineHeight
      : deltaMode === 2
        ? Math.max(viewportHeight, 1)
        : 1
  const distance = -deltaY * unitScale * FIRST_PERSON_MOVEMENT_CONFIG.scrollSensitivity
  const maximumDistance = FIRST_PERSON_MOVEMENT_CONFIG.scrollMaximumDistance

  state.remainingDistance = Math.max(
    -maximumDistance,
    Math.min(maximumDistance, state.remainingDistance + distance),
  )
}

export function stepScrollMovement(state: ScrollMovementState, deltaSeconds: number) {
  const delta = Math.min(Math.max(deltaSeconds, 0), 0.05)

  if (delta === 0) {
    return 0
  }

  const remainingDistance = state.remainingDistance

  if (Math.abs(remainingDistance) < 1e-4) {
    state.remainingDistance = 0
    state.velocity = 0
    return 0
  }

  const targetVelocity =
    Math.sign(remainingDistance) *
    Math.min(
      FIRST_PERSON_MOVEMENT_CONFIG.scrollMaximumSpeed,
      Math.sqrt(2 * FIRST_PERSON_MOVEMENT_CONFIG.scrollBraking * Math.abs(remainingDistance)),
    )

  if (state.velocity * targetVelocity < 0) {
    state.velocity = 0
  }

  const interpolation = 1 - Math.exp(-FIRST_PERSON_MOVEMENT_CONFIG.scrollSmoothing * delta)
  state.velocity += (targetVelocity - state.velocity) * interpolation

  const movement = state.velocity * delta

  if (Math.abs(movement) >= Math.abs(remainingDistance)) {
    state.remainingDistance = 0
    state.velocity = 0
    return remainingDistance
  }

  state.remainingDistance -= movement
  return movement
}
