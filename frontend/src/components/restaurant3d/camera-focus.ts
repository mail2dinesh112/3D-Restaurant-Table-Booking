/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Grid-based collision-safe camera routes for table focus.
 */

import {
  isPositionBlocked,
  PLAYER_RADIUS,
  restaurantColliders,
  restaurantMovementBounds,
} from '@/components/restaurant3d/restaurant-collisions'
import type {
  MovementBounds,
  MovementCollider,
  Point2,
} from '@/components/restaurant3d/restaurant-collisions'

// =========================================================
// ROUTE PLANNING
// =========================================================

const GRID_SPACING = 0.4
const CONNECTOR_SAMPLE_SPACING = 0.12

export interface CameraRoute {
  points: Point2[]
  length: number
}

interface NavigationGrid {
  columns: number
  rows: number
  walkable: Uint8Array
  parents: Int32Array
  distances: Float32Array
}

function getGridSize(bounds: MovementBounds) {
  return {
    columns: Math.floor((bounds.maxX - bounds.minX) / GRID_SPACING) + 1,
    rows: Math.floor((bounds.maxZ - bounds.minZ) / GRID_SPACING) + 1,
  }
}

function getCellPosition(column: number, row: number, bounds: MovementBounds): Point2 {
  return {
    x: bounds.minX + column * GRID_SPACING,
    z: bounds.minZ + row * GRID_SPACING,
  }
}

function getCellCoordinates(point: Point2, bounds: MovementBounds, columns: number, rows: number) {
  return {
    column: Math.max(0, Math.min(columns - 1, Math.round((point.x - bounds.minX) / GRID_SPACING))),
    row: Math.max(0, Math.min(rows - 1, Math.round((point.z - bounds.minZ) / GRID_SPACING))),
  }
}

function getIndex(column: number, row: number, columns: number) {
  return row * columns + column
}

function isConnectorClear(
  start: Point2,
  end: Point2,
  colliders: readonly MovementCollider[],
  bounds: MovementBounds,
) {
  const distance = Math.hypot(end.x - start.x, end.z - start.z)
  const samples = Math.ceil(distance / CONNECTOR_SAMPLE_SPACING)

  for (let sample = 1; sample < samples; sample += 1) {
    const progress = sample / samples
    const position = {
      x: start.x + (end.x - start.x) * progress,
      z: start.z + (end.z - start.z) * progress,
    }

    if (isPositionBlocked(position, colliders, bounds, PLAYER_RADIUS)) {
      return false
    }
  }

  return true
}

function createNavigationGrid(
  colliders: readonly MovementCollider[],
  bounds: MovementBounds,
): NavigationGrid {
  const { columns, rows } = getGridSize(bounds)
  const cellCount = columns * rows
  const walkable = new Uint8Array(cellCount)

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = getIndex(column, row, columns)
      const position = getCellPosition(column, row, bounds)
      walkable[index] = Number(!isPositionBlocked(position, colliders, bounds, PLAYER_RADIUS))
    }
  }

  return {
    columns,
    rows,
    walkable,
    parents: new Int32Array(cellCount).fill(-2),
    distances: new Float32Array(cellCount),
  }
}

function findNearestCell(
  point: Point2,
  grid: NavigationGrid,
  colliders: readonly MovementCollider[],
  bounds: MovementBounds,
  requireReachable: boolean,
) {
  const origin = getCellCoordinates(point, bounds, grid.columns, grid.rows)
  let nearestIndex = -1
  let nearestDistance = Number.POSITIVE_INFINITY

  for (let radius = 0; radius <= 8; radius += 1) {
    const minColumn = Math.max(0, origin.column - radius)
    const maxColumn = Math.min(grid.columns - 1, origin.column + radius)
    const minRow = Math.max(0, origin.row - radius)
    const maxRow = Math.min(grid.rows - 1, origin.row + radius)

    for (let row = minRow; row <= maxRow; row += 1) {
      for (let column = minColumn; column <= maxColumn; column += 1) {
        if (
          radius > 0 &&
          column !== minColumn &&
          column !== maxColumn &&
          row !== minRow &&
          row !== maxRow
        ) {
          continue
        }

        const index = getIndex(column, row, grid.columns)
        if (!grid.walkable[index] || (requireReachable && grid.parents[index] === -2)) {
          continue
        }

        const cell = getCellPosition(column, row, bounds)
        const distance = Math.hypot(cell.x - point.x, cell.z - point.z)

        if (distance < nearestDistance && isConnectorClear(point, cell, colliders, bounds)) {
          nearestIndex = index
          nearestDistance = distance
        }
      }
    }

    if (nearestIndex >= 0) {
      return { index: nearestIndex, distance: nearestDistance }
    }
  }

  return null
}

function populateReachableCells(startIndex: number, grid: NavigationGrid) {
  const queue = new Int32Array(grid.walkable.length)
  let queueStart = 0
  let queueEnd = 0

  grid.parents[startIndex] = -1
  queue[queueEnd] = startIndex
  queueEnd += 1

  while (queueStart < queueEnd) {
    const currentIndex = queue[queueStart]
    queueStart += 1
    if (currentIndex === undefined) {
      continue
    }

    const column = currentIndex % grid.columns
    const row = Math.floor(currentIndex / grid.columns)
    const neighbors = [
      column > 0 ? currentIndex - 1 : -1,
      column < grid.columns - 1 ? currentIndex + 1 : -1,
      row > 0 ? currentIndex - grid.columns : -1,
      row < grid.rows - 1 ? currentIndex + grid.columns : -1,
    ]

    for (const neighborIndex of neighbors) {
      if (
        neighborIndex < 0 ||
        !grid.walkable[neighborIndex] ||
        grid.parents[neighborIndex] !== -2
      ) {
        continue
      }

      grid.parents[neighborIndex] = currentIndex
      const currentDistance = grid.distances[currentIndex]
      if (currentDistance === undefined) {
        throw new Error('The navigation grid is missing a reachable-cell distance.')
      }

      grid.distances[neighborIndex] = currentDistance + GRID_SPACING
      queue[queueEnd] = neighborIndex
      queueEnd += 1
    }
  }
}

function reconstructRoute(
  start: Point2,
  end: Point2,
  startIndex: number,
  endIndex: number,
  grid: NavigationGrid,
  bounds: MovementBounds,
) {
  const routeCells: Point2[] = []
  let currentIndex = endIndex

  while (currentIndex !== startIndex) {
    routeCells.push(
      getCellPosition(currentIndex % grid.columns, Math.floor(currentIndex / grid.columns), bounds),
    )
    const parentIndex = grid.parents[currentIndex]
    if (parentIndex === undefined || parentIndex < 0) {
      throw new Error('The camera route could not be reconstructed from the navigation grid.')
    }
    currentIndex = parentIndex
  }

  routeCells.push(
    getCellPosition(startIndex % grid.columns, Math.floor(startIndex / grid.columns), bounds),
  )
  routeCells.reverse()

  const points = [start, ...routeCells, end]
  const simplifiedPoints: Point2[] = []

  points.forEach((point) => {
    const previous = simplifiedPoints.at(-1)
    const beforePrevious = simplifiedPoints.at(-2)

    if (
      previous &&
      beforePrevious &&
      Math.abs(
        (previous.x - beforePrevious.x) * (point.z - previous.z) -
          (previous.z - beforePrevious.z) * (point.x - previous.x),
      ) < 0.001
    ) {
      simplifiedPoints[simplifiedPoints.length - 1] = point
      return
    }

    if (!previous || Math.hypot(point.x - previous.x, point.z - previous.z) > 0.001) {
      simplifiedPoints.push(point)
    }
  })

  const length = simplifiedPoints.slice(1).reduce((total, point, index) => {
    const previous = simplifiedPoints[index]
    return previous ? total + Math.hypot(point.x - previous.x, point.z - previous.z) : total
  }, 0)

  return { points: simplifiedPoints, length }
}

function findRouteToTargets(
  start: Point2,
  targets: readonly Point2[],
  colliders: readonly MovementCollider[],
  bounds: MovementBounds,
): CameraRoute | null {
  if (isPositionBlocked(start, colliders, bounds, PLAYER_RADIUS)) {
    return null
  }

  const grid = createNavigationGrid(colliders, bounds)
  const startCell = findNearestCell(start, grid, colliders, bounds, false)

  if (!startCell) {
    return null
  }

  populateReachableCells(startCell.index, grid)

  let bestTarget: Point2 | null = null
  let bestCell: { index: number; distance: number } | null = null
  let bestScore = Number.POSITIVE_INFINITY

  for (const target of targets) {
    if (isPositionBlocked(target, colliders, bounds, PLAYER_RADIUS)) {
      continue
    }

    const targetCell = findNearestCell(target, grid, colliders, bounds, true)
    if (!targetCell) {
      continue
    }

    const score =
      (grid.distances[targetCell.index] ?? Number.POSITIVE_INFINITY) + targetCell.distance
    if (score < bestScore) {
      bestScore = score
      bestTarget = target
      bestCell = targetCell
    }
  }

  if (!bestTarget || !bestCell) {
    return null
  }

  return reconstructRoute(start, bestTarget, startCell.index, bestCell.index, grid, bounds)
}

// =========================================================
// FOCUS ROUTES
// =========================================================

export function findSafeRouteToPosition(
  start: Point2,
  end: Point2,
  colliders: readonly MovementCollider[] = restaurantColliders,
  bounds: MovementBounds = restaurantMovementBounds,
): CameraRoute | null {
  return findRouteToTargets(start, [end], colliders, bounds)
}

export function findSafeFocusRoute(
  start: Point2,
  tablePosition: Point2,
  colliders: readonly MovementCollider[] = restaurantColliders,
  bounds: MovementBounds = restaurantMovementBounds,
): CameraRoute | null {
  const targets: Point2[] = []
  const radii = [2.8, 3.2, 3.6]

  for (const radius of radii) {
    for (let step = 0; step < 16; step += 1) {
      const angle = (step / 16) * Math.PI * 2
      targets.push({
        x: tablePosition.x + Math.cos(angle) * radius,
        z: tablePosition.z + Math.sin(angle) * radius,
      })
    }
  }

  return findRouteToTargets(start, targets, colliders, bounds)
}
