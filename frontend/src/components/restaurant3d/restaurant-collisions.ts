/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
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

function tableCollider(table: RestaurantTable): CircleCollider {
  const dimensions = getTableDimensions(table)
  const halfWidth = dimensions.width / 2
  const halfDepth = dimensions.depth / 2
  const radius = dimensions.roundRadius ?? Math.hypot(halfWidth, halfDepth)

  return {
    type: 'circle',
    x: table.position[0],
    z: table.position[2],
    radius,
  }
}

export function createRestaurantColliders(tables: readonly RestaurantTable[]): MovementCollider[] {
  return [
    ...restaurantLayout.colliders.map((collider): BoxCollider => ({
      type: 'box',
      x: collider.position[0],
      z: collider.position[2],
      width: collider.size[0],
      depth: collider.size[2],
    })),
    ...tables.flatMap((table) => [
      tableCollider(table),
      ...getChairPlacements(table).map((chair): CircleCollider => ({
        type: 'circle',
        x: chair.position[0],
        z: chair.position[2],
        radius: 0.34,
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
  const nearestX = Math.max(
    collider.x - collider.width / 2,
    Math.min(position.x, collider.x + collider.width / 2),
  )
  const nearestZ = Math.max(
    collider.z - collider.depth / 2,
    Math.min(position.z, collider.z + collider.depth / 2),
  )
  const distanceX = position.x - nearestX
  const distanceZ = position.z - nearestZ

  return distanceX * distanceX + distanceZ * distanceZ < radius * radius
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

export function moveWithCollisions(
  position: Point2,
  movement: Point2,
  colliders: readonly MovementCollider[],
  bounds: MovementBounds,
  radius = PLAYER_RADIUS,
): Point2 {
  const nextX = { x: position.x + movement.x, z: position.z }
  const resolvedX = isPositionBlocked(nextX, colliders, bounds, radius) ? position.x : nextX.x
  const nextZ = { x: resolvedX, z: position.z + movement.z }

  return isPositionBlocked(nextZ, colliders, bounds, radius)
    ? { x: resolvedX, z: position.z }
    : nextZ
}
