/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Procedural restaurant tables and instanced dining chairs.
 */

import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'

import { getChairPlacements, getTableDimensions } from '@/config/restaurant-layout'
import type { ChairPlacement } from '@/config/restaurant-layout'
import { BISTRO_PALETTE } from '@/config/restaurant-theme'
import { TableHighlight } from '@/components/restaurant3d/TableHighlight'
import type { RestaurantTableWithAvailability, TableAvailabilityStatus } from '@/types/table'

// =========================================================
// SHARED FURNITURE FINISHES
// =========================================================

function createRoundedPrismGeometry(
  width: number,
  depth: number,
  thickness: number,
  radius: number,
  bevel: number,
) {
  const halfWidth = width / 2
  const halfDepth = depth / 2
  const shape = new THREE.Shape()
  shape.moveTo(-halfWidth + radius, -halfDepth)
  shape.lineTo(halfWidth - radius, -halfDepth)
  shape.quadraticCurveTo(halfWidth, -halfDepth, halfWidth, -halfDepth + radius)
  shape.lineTo(halfWidth, halfDepth - radius)
  shape.quadraticCurveTo(halfWidth, halfDepth, halfWidth - radius, halfDepth)
  shape.lineTo(-halfWidth + radius, halfDepth)
  shape.quadraticCurveTo(-halfWidth, halfDepth, -halfWidth, halfDepth - radius)
  shape.lineTo(-halfWidth, -halfDepth + radius)
  shape.quadraticCurveTo(-halfWidth, -halfDepth, -halfWidth + radius, -halfDepth)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: bevel,
    bevelThickness: bevel,
    depth: thickness,
    steps: 1,
  })

  geometry.rotateX(Math.PI / 2)
  geometry.translate(0, thickness / 2, 0)
  return geometry
}

function createCurvedChairBackrest() {
  const shape = new THREE.Shape()
  shape.moveTo(-0.27, -0.18)
  shape.quadraticCurveTo(0, -0.35, 0.27, -0.18)
  shape.lineTo(0.235, -0.25)
  shape.quadraticCurveTo(0, -0.405, -0.235, -0.25)
  shape.closePath()

  const geometry = new THREE.ExtrudeGeometry(shape, {
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.014,
    bevelThickness: 0.012,
    depth: 0.53,
    steps: 1,
  })

  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, 0.55, 0)
  return geometry
}

const CHAIR_SEAT_GEOMETRY = createRoundedPrismGeometry(0.54, 0.5, 0.1, 0.09, 0.012)
const CHAIR_BACKREST_GEOMETRY = createCurvedChairBackrest()
const TABLETOP_GEOMETRIES = {
  round: new THREE.CylinderGeometry(0.58, 0.58, 0.12, 48),
  square: createRoundedPrismGeometry(1.34, 1.34, 0.1, 0.1, 0.016),
  rectangle: createRoundedPrismGeometry(1.72, 1.02, 0.1, 0.1, 0.016),
}
const CHAIR_LEG_GEOMETRY = new THREE.CylinderGeometry(0.026, 0.04, 0.48, 10)
const TABLE_LEG_GEOMETRY = new THREE.CylinderGeometry(0.043, 0.065, 0.7, 12)
const TABLE_PEDESTAL_GEOMETRY = new THREE.CylinderGeometry(0.13, 0.2, 0.64, 24)
const TABLE_BASE_GEOMETRY = new THREE.CylinderGeometry(0.3, 0.3, 0.09, 32)
const TABLE_WOOD_MATERIAL = new THREE.MeshStandardMaterial({
  color: BISTRO_PALETTE.walnut,
  metalness: 0.025,
  roughness: 0.48,
})
const CHAIR_WOOD_MATERIAL = new THREE.MeshStandardMaterial({
  color: BISTRO_PALETTE.walnut,
  roughness: 0.62,
})
const CHAIR_UPHOLSTERY_MATERIAL = new THREE.MeshStandardMaterial({
  color: BISTRO_PALETTE.olive,
  roughness: 0.88,
})

// =========================================================
// CHAIR INSTANCING
// =========================================================

interface ChairSetProps {
  placements: ChairPlacement[]
}

function ChairSet({ placements }: ChairSetProps) {
  const seatRef = useRef<THREE.InstancedMesh>(null)
  const backRef = useRef<THREE.InstancedMesh>(null)
  const legRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const seatMesh = seatRef.current
    const backMesh = backRef.current
    const legMesh = legRef.current

    if (!seatMesh || !backMesh || !legMesh) {
      return
    }

    const dummy = new THREE.Object3D()

    placements.forEach((chair, index) => {
      dummy.position.set(chair.position[0], 0.48, chair.position[2])
      dummy.rotation.set(0, chair.rotation, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      seatMesh.setMatrixAt(index, dummy.matrix)

      dummy.position.set(chair.position[0], 0, chair.position[2])
      dummy.rotation.set(0, chair.rotation, 0)
      dummy.updateMatrix()
      backMesh.setMatrixAt(index, dummy.matrix)

      const localLegOffsets = [
        [-0.19, -0.18],
        [-0.19, 0.18],
        [0.19, -0.18],
        [0.19, 0.18],
      ] as const

      localLegOffsets.forEach(([localX, localZ], legIndex) => {
        const rotatedX = localX * Math.cos(chair.rotation) + localZ * Math.sin(chair.rotation)
        const rotatedZ = -localX * Math.sin(chair.rotation) + localZ * Math.cos(chair.rotation)

        dummy.position.set(chair.position[0] + rotatedX, 0.24, chair.position[2] + rotatedZ)
        dummy.rotation.set(localZ * 0.08, chair.rotation, -localX * 0.08)
        dummy.updateMatrix()
        legMesh.setMatrixAt(index * localLegOffsets.length + legIndex, dummy.matrix)
      })
    })

    seatMesh.instanceMatrix.needsUpdate = true
    backMesh.instanceMatrix.needsUpdate = true
    legMesh.instanceMatrix.needsUpdate = true
    seatMesh.computeBoundingSphere()
    backMesh.computeBoundingSphere()
    legMesh.computeBoundingSphere()
  }, [placements])

  return (
    <>
      <instancedMesh
        ref={seatRef}
        args={[CHAIR_SEAT_GEOMETRY, CHAIR_UPHOLSTERY_MATERIAL, placements.length]}
        castShadow
        receiveShadow
        dispose={null}
      />
      <instancedMesh
        ref={backRef}
        args={[CHAIR_BACKREST_GEOMETRY, CHAIR_UPHOLSTERY_MATERIAL, placements.length]}
        castShadow
        receiveShadow
        dispose={null}
      />
      <instancedMesh
        ref={legRef}
        args={[CHAIR_LEG_GEOMETRY, CHAIR_WOOD_MATERIAL, placements.length * 4]}
        castShadow
        dispose={null}
      />
    </>
  )
}

// =========================================================
// TABLE MODELS
// =========================================================

interface RestaurantTableProps {
  table: RestaurantTableWithAvailability
  status: TableAvailabilityStatus
  selected: boolean
  onSelect: (tableId: string) => void
}

function RestaurantTable({ table, status, selected, onSelect }: RestaurantTableProps) {
  const dimensions = getTableDimensions(table)
  const tableTopY = 0.78
  const { gl } = useThree()
  const [hovered, setHovered] = useState(false)

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    if (event.delta > 6) {
      return
    }

    onSelect(table.id)
  }

  function handlePointerOver(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    setHovered(true)
    if (event.buttons === 0) {
      gl.domElement.style.cursor = 'pointer'
    }
  }

  function handlePointerOut(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    setHovered(false)
    if (event.buttons === 0) {
      gl.domElement.style.cursor = 'grab'
    }
  }

  return (
    <group
      name={`table-${table.tableNumber}`}
      position={table.position}
      rotation={[0, table.rotation, 0]}
    >
      <TableHighlight
        width={dimensions.width}
        depth={dimensions.depth}
        roundRadius={dimensions.roundRadius}
        status={status}
        selected={selected}
        hovered={hovered}
      />
      {table.shape === 'round' ? (
        <>
          <mesh
            geometry={TABLETOP_GEOMETRIES.round}
            material={TABLE_WOOD_MATERIAL}
            castShadow
            receiveShadow
            position={[0, tableTopY, 0]}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            dispose={null}
          ></mesh>
          <mesh
            geometry={TABLE_PEDESTAL_GEOMETRY}
            material={CHAIR_WOOD_MATERIAL}
            castShadow
            position={[0, 0.405, 0]}
            dispose={null}
          ></mesh>
          <mesh
            geometry={TABLE_BASE_GEOMETRY}
            material={CHAIR_WOOD_MATERIAL}
            castShadow
            position={[0, 0.08, 0]}
            dispose={null}
          ></mesh>
        </>
      ) : (
        <>
          <mesh
            geometry={
              table.shape === 'square' ? TABLETOP_GEOMETRIES.square : TABLETOP_GEOMETRIES.rectangle
            }
            material={TABLE_WOOD_MATERIAL}
            castShadow
            receiveShadow
            position={[0, tableTopY, 0]}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            dispose={null}
          ></mesh>
          {[-1, 1].flatMap((xSide) =>
            [-1, 1].map((zSide) => (
              <mesh
                key={`${xSide}-${zSide}`}
                geometry={TABLE_LEG_GEOMETRY}
                material={CHAIR_WOOD_MATERIAL}
                castShadow
                position={[
                  xSide * (dimensions.width / 2 - 0.1),
                  0.37,
                  zSide * (dimensions.depth / 2 - 0.1),
                ]}
                dispose={null}
              ></mesh>
            )),
          )}
        </>
      )}
    </group>
  )
}

// =========================================================
// FURNITURE SCENE
// =========================================================

interface RestaurantFurnitureProps {
  tables: readonly RestaurantTableWithAvailability[]
  selectedTableId: string | null
  onTableSelect: (tableId: string) => void
}

export function RestaurantFurniture({
  tables,
  selectedTableId,
  onTableSelect,
}: RestaurantFurnitureProps) {
  const visibleTables = useMemo(
    () => tables.filter((table) => table.isActive && table.status !== 'TOO_SMALL'),
    [tables],
  )
  const chairPlacements = useMemo(() => visibleTables.flatMap(getChairPlacements), [visibleTables])

  return (
    <group>
      {visibleTables.map((table) => {
        return (
          <RestaurantTable
            key={table.id}
            table={table}
            status={table.status}
            selected={selectedTableId === table.id}
            onSelect={onTableSelect}
          />
        )
      })}
      <ChairSet placements={chairPlacements} />
    </group>
  )
}
