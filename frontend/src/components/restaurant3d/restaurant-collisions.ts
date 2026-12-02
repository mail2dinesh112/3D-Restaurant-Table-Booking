/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Lightweight XZ-plane collision helpers for first-person movement.
 */

import {
  getChairPlacements,
  getTableDimensions,
  restaurantLayout,
} from '@/config/restaurant-layout'
import type { RestaurantTable } from '@/schemas/restaurant-layout.schema'

// =========================================================
// COLLISION TYPES
// =========================================================

export interface Point2 {
  x: number
  z: number
}

export interface BoxCollider {
  type: 'box'
  x: number
  z: number
  width: number
  depth: number
  rotation?: number
}

export interface CircleCollider {
  type: 'circle'
  x: number
  z: number
  radius: number
}

export type MovementCollider = BoxCollider | CircleCollider

export interface MovementBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export const PLAYER_RADIUS = 0.28

// =========================================================
// COLLISION WORLD
// =========================================================

function tableCollider(table: RestaurantTable): MovementCollider {
  const dimensions = getTableDimensions(table)

  if (dimensions.roundRadius !== undefined) {
    return {
      type: 'circle',
      x: table.position[0],
      z: table.position[2],
      radius: dimensions.roundRadius,
    }
  }

  return {
    type: 'box',
    x: table.position[0],
    z: table.position[2],
    width: dimensions.width,
    depth: dimensions.depth,
    rotation: table.rotation,
  }
}

export function createRestaurantColliders(tables: readonly RestaurantTable[]): MovementCollider[] {
  return [
    ...restaurantLayout.colliders.map((collider): BoxCollider => ({
      type: 'box',
      x: collider.position[0],
      z: collider.position[2],
      width: (collider.collisionSize ?? collider.size)[0],
      depth: (collider.collisionSize ?? collider.size)[2],
    })),
    ...tables.flatMap((table) => [
      tableCollider(table),
      ...getChairPlacements(table).map((chair): BoxCollider => ({
        type: 'box',
        x: chair.position[0] + Math.sin(chair.rotation) * 0.08,
        z: chair.position[2] + Math.cos(chair.rotation) * 0.08,
        width: 0.54,
        depth: 0.66,
        rotation: chair.rotation,
      })),
    ]),
    ...restaurantLayout.plants.map((plant): CircleCollider => ({
      type: 'circle',
      x: plant.position[0],
      z: plant.position[2],
      radius: 0.42 * plant.scale,
    })),
  ]
}

export const restaurantColliders = createRestaurantColliders(restaurantLayout.tables)

export const restaurantMovementBounds: MovementBounds = {
  minX: -restaurantLayout.scene.dimensions.width / 2 + PLAYER_RADIUS,
  maxX: restaurantLayout.scene.dimensions.width / 2 - PLAYER_RADIUS,
  minZ: -restaurantLayout.scene.dimensions.depth / 2 + PLAYER_RADIUS,
  maxZ: restaurantLayout.scene.dimensions.depth / 2 - PLAYER_RADIUS,
}

// =========================================================
// COLLISION RESOLUTION
// =========================================================

function collidesWithBox(position: Point2, radius: number, collider: BoxCollider): boolean {
  const rotation = collider.rotation ?? 0
  const cosine = Math.cos(rotation)
  const sine = Math.sin(rotation)
  const offsetX = position.x - collider.x
  const offsetZ = position.z - collider.z
  const localX = offsetX * cosine - offsetZ * sine
  const localZ = offsetX * sine + offsetZ * cosine
  const nearestX = Math.max(-collider.width / 2, Math.min(localX, collider.width / 2))
  const nearestZ = Math.max(-collider.depth / 2, Math.min(localZ, collider.depth / 2))
  const distanceX = localX - nearestX
  const distanceZ = localZ - nearestZ

  return distanceX * distanceX + distanceZ * distanceZ < radius * radius
}

function getBoxContactNormal(position: Point2, collider: BoxCollider): Point2 {
  const rotation = collider.rotation ?? 0
  const cosine = Math.cos(rotation)
  const sine = Math.sin(rotation)
  const offsetX = position.x - collider.x
  const offsetZ = position.z - collider.z
  const localX = offsetX * cosine - offsetZ * sine
  const localZ = offsetX * sine + offsetZ * cosine
  const nearestX = Math.max(-collider.width / 2, Math.min(localX, collider.width / 2))
  const nearestZ = Math.max(-collider.depth / 2, Math.min(localZ, collider.depth / 2))
  let normalX = localX - nearestX
  let normalZ = localZ - nearestZ
  const length = Math.hypot(normalX, normalZ)

  if (length > 1e-8) {
    normalX /= length
    normalZ /= length
  } else {
    const edges = [
      { distance: localX + collider.width / 2, x: -1, z: 0 },
      { distance: collider.width / 2 - localX, x: 1, z: 0 },
      { distance: localZ + collider.depth / 2, x: 0, z: -1 },
      { distance: collider.depth / 2 - localZ, x: 0, z: 1 },
    ]
    const nearestEdge = edges.reduce((nearest, edge) =>
      edge.distance < nearest.distance ? edge : nearest,
    )
    normalX = nearestEdge.x
    normalZ = nearestEdge.z
  }

  return {
    x: normalX * cosine + normalZ * sine,
    z: -normalX * sine + normalZ * cosine,
  }
}

function getContactNormal(position: Point2, movement: Point2, collider: MovementCollider): Point2 {
  if (collider.type === 'box') {
    return getBoxContactNormal(position, collider)
  }

  const distanceX = position.x - collider.x
  const distanceZ = position.z - collider.z
  const length = Math.hypot(distanceX, distanceZ)

  if (length > 1e-8) {
    return { x: distanceX / length, z: distanceZ / length }
  }

  const movementLength = Math.hypot(movement.x, movement.z)
  return movementLength > 1e-8
    ? { x: -movement.x / movementLength, z: -movement.z / movementLength }
    : { x: 1, z: 0 }
}

function collidesWithCircle(position: Point2, radius: number, collider: CircleCollider): boolean {
  const distanceX = position.x - collider.x
  const distanceZ = position.z - collider.z
  const combinedRadius = radius + collider.radius

  return distanceX * distanceX + distanceZ * distanceZ < combinedRadius * combinedRadius
}

export function isPositionBlocked(
  position: Point2,
  colliders: readonly MovementCollider[],
  bounds: MovementBounds,
  radius = PLAYER_RADIUS,
): boolean {
  if (
    position.x < bounds.minX ||
    position.x > bounds.maxX ||
    position.z < bounds.minZ ||
    position.z > bounds.maxZ
  ) {
    return true
  }

  return colliders.some((collider) =>
    collider.type === 'box'
      ? collidesWithBox(position, radius, collider)
      : collidesWithCircle(position, radius, collider),
  )
}

function isColliderBlocked(position: Point2, collider: MovementCollider, radius: number): boolean {
  if (collider.type === 'box') {
    return collidesWithBox(position, radius, collider)
  }

  return collidesWithCircle(position, radius, collider)
}

export function moveWithCollisions(
  position: Point2,
  movement: Point2,
  colliders: readonly MovementCollider[],
  bounds: MovementBounds,
  radius = PLAYER_RADIUS,
): Point2 {
  const distance = Math.hypot(movement.x, movement.z)
  const stepCount = Math.max(1, Math.ceil(distance / Math.max(radius * 0.5, 0.05)))
  const stepX = movement.x / stepCount
  const stepZ = movement.z / stepCount
  const resolved = { ...position }

  for (let step = 0; step < stepCount; step += 1) {
    const candidate = { x: resolved.x + stepX, z: resolved.z + stepZ }

    if (!isPositionBlocked(candidate, colliders, bounds, radius)) {
      resolved.x = candidate.x
      resolved.z = candidate.z
      continue
    }

    let slideX = stepX
    let slideZ = stepZ
    let slideApplied = false

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const slideCandidate = { x: resolved.x + slideX, z: resolved.z + slideZ }
      if (!isPositionBlocked(slideCandidate, colliders, bounds, radius)) {
        resolved.x = slideCandidate.x
        resolved.z = slideCandidate.z
        slideApplied = true
        break
      }

      let projected = false
      colliders.forEach((collider) => {
        if (!isColliderBlocked(slideCandidate, collider, radius)) {
          return
        }

        const normal = getContactNormal(slideCandidate, { x: slideX, z: slideZ }, collider)
        const inwardMovement = slideX * normal.x + slideZ * normal.z

        if (inwardMovement < 0) {
          slideX -= inwardMovement * normal.x
          slideZ -= inwardMovement * normal.z
          projected = true
        }
      })

      if (!projected) {
        break
      }
    }

    if (slideApplied) {
      continue
    }

    const axes = [
      { x: stepX, z: 0, magnitude: Math.abs(stepX) },
      { x: 0, z: stepZ, magnitude: Math.abs(stepZ) },
    ].sort((first, second) => second.magnitude - first.magnitude)
    const clearAxis = axes.find((axis) => {
      const axisCandidate = { x: resolved.x + axis.x, z: resolved.z + axis.z }
      return !isPositionBlocked(axisCandidate, colliders, bounds, radius)
    })

    if (clearAxis) {
      resolved.x += clearAxis.x
      resolved.z += clearAxis.z
    }
  }

  return resolved
}
