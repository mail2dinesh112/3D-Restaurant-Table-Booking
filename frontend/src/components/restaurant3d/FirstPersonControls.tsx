/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Smooth keyboard/scroll movement and drag-look camera controls.
 */

import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import { restaurantLayout } from '@/config/restaurant-layout'
import {
  moveWithCollisions,
  PLAYER_RADIUS,
  restaurantMovementBounds,
} from '@/components/restaurant3d/restaurant-collisions'
import type { MovementCollider } from '@/components/restaurant3d/restaurant-collisions'
import {
  createScrollMovementState,
  FIRST_PERSON_MOVEMENT_CONFIG,
  queueWheelMovement,
  stepScrollMovement,
} from '@/components/restaurant3d/first-person-scroll'

// =========================================================
// FIRST-PERSON CONTROLS
// =========================================================

const LOOK_SENSITIVITY = 0.003
const MAX_PITCH = 0.48
const MOVEMENT_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowLeft',
  'ArrowDown',
  'ArrowRight',
])

interface NavigationLockRef {
  current: boolean
}

interface FirstPersonControlsProps {
  navigationLockRef: NavigationLockRef
  colliders: readonly MovementCollider[]
}

export function FirstPersonControls({ navigationLockRef, colliders }: FirstPersonControlsProps) {
  const { camera, gl } = useThree()
  const pressedKeys = useRef(new Set<string>())
  const velocity = useRef(new THREE.Vector2())
  const movement = useRef(new THREE.Vector2())
  const scrollMovement = useRef(createScrollMovementState())

  useEffect(() => {
    camera.position.set(...restaurantLayout.scene.camera.startPosition)
    camera.rotation.set(...restaurantLayout.scene.camera.startRotation)
    camera.rotation.order = 'YXZ'
  }, [camera])

  useEffect(() => {
    const canvas = gl.domElement
    const originalCursor = canvas.style.cursor
    const originalTouchAction = canvas.style.touchAction
    let activePointerId: number | null = null
    let previousX = 0
    let previousY = 0

    canvas.tabIndex = 0
    canvas.setAttribute('aria-label', 'Interactive first-person restaurant view')
    canvas.style.cursor = 'grab'
    canvas.style.touchAction = 'none'

    function onPointerDown(event: PointerEvent) {
      if (navigationLockRef.current || event.button !== 0 || event.pointerType !== 'mouse') {
        return
      }

      activePointerId = event.pointerId
      previousX = event.clientX
      previousY = event.clientY
      canvas.setPointerCapture(event.pointerId)
      canvas.focus({ preventScroll: true })
      canvas.style.cursor = 'grabbing'
      event.preventDefault()
    }

    function onPointerMove(event: PointerEvent) {
      if (navigationLockRef.current || activePointerId !== event.pointerId) {
        return
      }

      const deltaX = event.clientX - previousX
      const deltaY = event.clientY - previousY
      previousX = event.clientX
      previousY = event.clientY
      camera.rotation.y -= deltaX * LOOK_SENSITIVITY
      camera.rotation.x = THREE.MathUtils.clamp(
        camera.rotation.x - deltaY * LOOK_SENSITIVITY,
        -MAX_PITCH,
        MAX_PITCH,
      )
    }

    function onPointerEnd(event: PointerEvent) {
      if (activePointerId !== event.pointerId) {
        return
      }

      activePointerId = null
      canvas.style.cursor = 'grab'
    }

    function onKeyDown(event: KeyboardEvent) {
      if (navigationLockRef.current || !MOVEMENT_KEYS.has(event.code)) {
        return
      }

      const target = event.target

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      ) {
        return
      }

      pressedKeys.current.add(event.code)
      event.preventDefault()
    }

    function onKeyUp(event: KeyboardEvent) {
      pressedKeys.current.delete(event.code)
    }

    function onWheel(event: WheelEvent) {
      if (event.cancelable) {
        event.preventDefault()
      }

      if (event.ctrlKey || navigationLockRef.current) {
        return
      }

      queueWheelMovement(scrollMovement.current, event.deltaY, event.deltaMode, canvas.clientHeight)
    }

    function clearInput() {
      pressedKeys.current.clear()
      scrollMovement.current.remainingDistance = 0
      scrollMovement.current.velocity = 0
      activePointerId = null
      canvas.style.cursor = 'grab'
    }

    const wheelOptions: AddEventListenerOptions = { passive: false }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerEnd)
    canvas.addEventListener('pointercancel', onPointerEnd)
    canvas.addEventListener('wheel', onWheel, wheelOptions)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearInput)

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerEnd)
      canvas.removeEventListener('pointercancel', onPointerEnd)
      canvas.removeEventListener('wheel', onWheel, wheelOptions)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearInput)
      canvas.style.cursor = originalCursor
      canvas.style.touchAction = originalTouchAction
      canvas.removeAttribute('aria-label')
      canvas.removeAttribute('tabindex')
    }
  }, [camera, gl, navigationLockRef])

  useFrame((_, delta) => {
    if (navigationLockRef.current) {
      pressedKeys.current.clear()
      velocity.current.set(0, 0)
      scrollMovement.current.remainingDistance = 0
      scrollMovement.current.velocity = 0
      return
    }

    const keys = pressedKeys.current
    const direction = movement.current.set(
      Number(keys.has('KeyD') || keys.has('ArrowRight')) -
        Number(keys.has('KeyA') || keys.has('ArrowLeft')),
      Number(keys.has('KeyS') || keys.has('ArrowDown')) -
        Number(keys.has('KeyW') || keys.has('ArrowUp')),
    )

    if (direction.lengthSq() > 0) {
      direction.normalize().multiplyScalar(FIRST_PERSON_MOVEMENT_CONFIG.keyboardSpeed)
      const yaw = camera.rotation.y
      const targetX = direction.x * Math.cos(yaw) + direction.y * Math.sin(yaw)
      const targetZ = -direction.x * Math.sin(yaw) + direction.y * Math.cos(yaw)
      const damping = 1 - Math.exp(-12 * Math.min(delta, 0.05))

      velocity.current.x += (targetX - velocity.current.x) * damping
      velocity.current.y += (targetZ - velocity.current.y) * damping
    } else {
      const damping = Math.exp(-10 * Math.min(delta, 0.05))
      velocity.current.multiplyScalar(damping)
    }

    const step = Math.min(delta, 0.05)
    const scrollDistance = stepScrollMovement(scrollMovement.current, step)
    const yaw = camera.rotation.y
    const forwardX = -Math.sin(yaw)
    const forwardZ = -Math.cos(yaw)
    const movementX = velocity.current.x * step + forwardX * scrollDistance
    const movementZ = velocity.current.y * step + forwardZ * scrollDistance
    const movementLength = Math.hypot(movementX, movementZ)
    const maximumDistance = FIRST_PERSON_MOVEMENT_CONFIG.maximumMovementSpeed * step
    const movementScale =
      movementLength > maximumDistance && movementLength > 0 ? maximumDistance / movementLength : 1
    const nextPosition = moveWithCollisions(
      { x: camera.position.x, z: camera.position.z },
      {
        x: movementX * movementScale,
        z: movementZ * movementScale,
      },
      colliders,
      restaurantMovementBounds,
      PLAYER_RADIUS,
    )

    camera.position.x = nextPosition.x
    camera.position.y = restaurantLayout.scene.camera.eyeHeight
    camera.position.z = nextPosition.z
  })

  return null
}
