/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Cinematic table focus and collision-safe exploration restore.
 */

import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import { findSafeFocusRoute, findSafeRouteToPosition } from '@/components/restaurant3d/camera-focus'
import type { CameraRoute } from '@/components/restaurant3d/camera-focus'
import { restaurantLayout } from '@/config/restaurant-layout'
import type { MovementCollider } from '@/components/restaurant3d/restaurant-collisions'

// =========================================================
// CAMERA TRANSITIONS
// =========================================================

interface NavigationLockRef {
  current: boolean
}

export interface CameraFocusTarget {
  id: string
  position: [number, number, number]
}

interface CameraPose {
  position: [number, number, number]
  rotation: [number, number, number]
}

interface CameraTransition {
  route: CameraRoute
  elapsed: number
  duration: number
  startY: number
  endY: number
  startRotation: [number, number]
  endRotation: [number, number]
  isRestore: boolean
  restorePose: CameraPose | null
}

interface CameraFocusControllerProps {
  focusTarget: CameraFocusTarget | null
  navigationLockRef: NavigationLockRef
  onFocusError: (message: string | null) => void
  colliders: readonly MovementCollider[]
}

const TABLE_LOOK_AT_HEIGHT = 0.82

function easeInOutCubic(progress: number) {
  return progress < 0.5
    ? 4 * progress * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 3) / 2
}

function lerpAngle(start: number, end: number, progress: number) {
  const difference = Math.atan2(Math.sin(end - start), Math.cos(end - start))
  return start + difference * progress
}

function getFocusRotation(
  cameraPosition: THREE.Vector3,
  targetPosition: [number, number, number],
): [number, number] {
  const horizontalDistance = Math.hypot(
    targetPosition[0] - cameraPosition.x,
    targetPosition[2] - cameraPosition.z,
  )

  return [
    Math.atan2(-(targetPosition[0] - cameraPosition.x), -(targetPosition[2] - cameraPosition.z)),
    Math.atan2(TABLE_LOOK_AT_HEIGHT - cameraPosition.y, horizontalDistance),
  ]
}

function getRoutePoint(route: CameraRoute, distance: number) {
  let distanceRemaining = distance

  for (let index = 1; index < route.points.length; index += 1) {
    const previous = route.points[index - 1]
    const current = route.points[index]
    if (!previous || !current) {
      continue
    }

    const segmentLength = Math.hypot(current.x - previous.x, current.z - previous.z)

    if (distanceRemaining <= segmentLength || index === route.points.length - 1) {
      const progress = segmentLength === 0 ? 1 : distanceRemaining / segmentLength
      return {
        x: THREE.MathUtils.lerp(previous.x, current.x, progress),
        z: THREE.MathUtils.lerp(previous.z, current.z, progress),
      }
    }

    distanceRemaining -= segmentLength
  }

  return route.points.at(-1) ?? { x: 0, z: 0 }
}

function toPoint(position: THREE.Vector3) {
  return { x: position.x, z: position.z }
}

function toPose(camera: THREE.Camera): CameraPose {
  return {
    position: [camera.position.x, camera.position.y, camera.position.z],
    rotation: [camera.rotation.x, camera.rotation.y, camera.rotation.z],
  }
}

function createTransition(
  route: CameraRoute,
  camera: THREE.Camera,
  targetRotation: [number, number],
  endY: number,
  isRestore: boolean,
  restorePose: CameraPose | null,
): CameraTransition {
  return {
    route,
    elapsed: 0,
    duration: Math.min(3, Math.max(0.9, route.length / 3.8)),
    startY: camera.position.y,
    endY,
    startRotation: [camera.rotation.y, camera.rotation.x],
    endRotation: targetRotation,
    isRestore,
    restorePose,
  }
}

export function CameraFocusController({
  focusTarget,
  navigationLockRef,
  onFocusError,
  colliders,
}: CameraFocusControllerProps) {
  const { camera } = useThree()
  const savedPoseRef = useRef<CameraPose | null>(null)
  const transitionRef = useRef<CameraTransition | null>(null)

  useEffect(() => {
    if (focusTarget) {
      const createdExplorationPose = savedPoseRef.current === null
      if (createdExplorationPose) {
        savedPoseRef.current = toPose(camera)
      }

      const route = findSafeFocusRoute(
        toPoint(camera.position),
        {
          x: focusTarget.position[0],
          z: focusTarget.position[2],
        },
        colliders,
      )

      if (!route) {
        if (createdExplorationPose) {
          savedPoseRef.current = null
        }
        transitionRef.current = null
        navigationLockRef.current = false
        onFocusError(
          'No collision-free camera route to this table was found. You can still inspect its details.',
        )
        return
      }

      const focusDestination = route.points.at(-1)
      if (!focusDestination) {
        throw new Error('The camera focus route did not contain a destination.')
      }

      onFocusError(null)
      const finalCameraPosition = new THREE.Vector3(
        focusDestination.x,
        camera.position.y,
        focusDestination.z,
      )
      transitionRef.current = createTransition(
        route,
        camera,
        getFocusRotation(finalCameraPosition, focusTarget.position),
        restaurantLayout.scene.camera.eyeHeight,
        false,
        null,
      )
      navigationLockRef.current = true
      return
    }

    const savedPose = savedPoseRef.current
    if (!savedPose) {
      navigationLockRef.current = false
      return
    }

    const route = findSafeRouteToPosition(
      toPoint(camera.position),
      {
        x: savedPose.position[0],
        z: savedPose.position[2],
      },
      colliders,
    )

    if (!route) {
      savedPoseRef.current = null
      transitionRef.current = null
      navigationLockRef.current = false
      onFocusError('The exploration view could not be restored along a clear route.')
      return
    }

    onFocusError(null)
    transitionRef.current = createTransition(
      route,
      camera,
      [savedPose.rotation[1], savedPose.rotation[0]],
      savedPose.position[1],
      true,
      savedPose,
    )
    navigationLockRef.current = true
  }, [camera, colliders, focusTarget, navigationLockRef, onFocusError])

  useFrame((_, delta) => {
    const transition = transitionRef.current
    if (!transition) {
      return
    }

    transition.elapsed = Math.min(transition.elapsed + Math.min(delta, 0.05), transition.duration)
    const progress = easeInOutCubic(transition.elapsed / transition.duration)
    const point = getRoutePoint(transition.route, transition.route.length * progress)

    camera.position.set(
      point.x,
      THREE.MathUtils.lerp(transition.startY, transition.endY, progress),
      point.z,
    )
    camera.rotation.order = 'YXZ'
    camera.rotation.y = lerpAngle(transition.startRotation[0], transition.endRotation[0], progress)
    camera.rotation.x = THREE.MathUtils.lerp(
      transition.startRotation[1],
      transition.endRotation[1],
      progress,
    )

    if (transition.elapsed < transition.duration) {
      return
    }

    if (transition.isRestore && transition.restorePose) {
      camera.position.set(...transition.restorePose.position)
      camera.rotation.set(...transition.restorePose.rotation, 'YXZ')
      savedPoseRef.current = null
    }

    transitionRef.current = null
    navigationLockRef.current = false
  })

  return null
}
