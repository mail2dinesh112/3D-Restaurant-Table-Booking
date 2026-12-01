/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Projects table identity labels into the screen overlay.
 */

import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import { restaurantLayout } from '@/config/restaurant-layout'

// =========================================================
// TABLE LABEL PROJECTION
// =========================================================

interface TableLabelProjectorProps {
  labelElements: ReadonlyMap<string, HTMLDivElement>
}

export function TableLabelProjector({ labelElements }: TableLabelProjectorProps) {
  const { camera, size } = useThree()
  const projectedPosition = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    camera.updateMatrixWorld()
    const candidates: Array<{
      element: HTMLDivElement
      x: number
      y: number
      width: number
      height: number
      selected: boolean
      distance: number
    }> = []

    restaurantLayout.tables.forEach((table) => {
      const element = labelElements.get(table.id)
      if (!element) {
        return
      }

      projectedPosition.set(table.position[0], 1.55, table.position[2]).project(camera)

      const isInView =
        projectedPosition.z > -1 &&
        projectedPosition.z < 1 &&
        projectedPosition.x >= -1 &&
        projectedPosition.x <= 1 &&
        projectedPosition.y >= -1 &&
        projectedPosition.y <= 1

      if (!isInView) {
        element.style.visibility = 'hidden'
        return
      }

      const x = ((projectedPosition.x + 1) / 2) * size.width
      const y = ((1 - projectedPosition.y) / 2) * size.height
      element.style.left = `${x}px`
      element.style.top = `${y}px`
      candidates.push({
        element,
        x,
        y,
        width: element.offsetWidth,
        height: element.offsetHeight,
        selected: element.dataset.selected === 'true',
        distance: camera.position.distanceToSquared(
          projectedPosition.set(table.position[0], 1.55, table.position[2]),
        ),
      })
    })

    candidates.sort(
      (left, right) =>
        Number(right.selected) - Number(left.selected) || left.distance - right.distance,
    )

    const visibleLabels: Array<{ left: number; top: number; right: number; bottom: number }> = []
    candidates.forEach((candidate) => {
      const bounds = {
        left: candidate.x - candidate.width / 2 - 5,
        top: candidate.y - candidate.height / 2 - 4,
        right: candidate.x + candidate.width / 2 + 5,
        bottom: candidate.y + candidate.height / 2 + 4,
      }
      const overlaps = visibleLabels.some(
        (visible) =>
          bounds.left < visible.right &&
          bounds.right > visible.left &&
          bounds.top < visible.bottom &&
          bounds.bottom > visible.top,
      )

      candidate.element.style.visibility = overlaps ? 'hidden' : 'visible'
      if (!overlaps) {
        visibleLabels.push(bounds)
      }
    })
  })

  return null
}
