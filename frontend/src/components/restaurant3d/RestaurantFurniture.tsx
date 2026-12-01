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
import { TableHighlight } from '@/components/restaurant3d/TableHighlight'
import type { RestaurantTableWithAvailability, TableAvailabilityStatus } from '@/types/table'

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

      dummy.position.set(chair.position[0], 0.88, chair.position[2])
      dummy.position.x += Math.sin(chair.rotation) * 0.27
      dummy.position.z += Math.cos(chair.rotation) * 0.27
      dummy.rotation.set(0, chair.rotation, 0)
      dummy.updateMatrix()
      backMesh.setMatrixAt(index, dummy.matrix)

      const localLegOffsets = [
        [-0.22, -0.22],
        [-0.22, 0.22],
        [0.22, -0.22],
        [0.22, 0.22],
      ] as const

      localLegOffsets.forEach(([localX, localZ], legIndex) => {
        const rotatedX = localX * Math.cos(chair.rotation) + localZ * Math.sin(chair.rotation)
        const rotatedZ = -localX * Math.sin(chair.rotation) + localZ * Math.cos(chair.rotation)

        dummy.position.set(chair.position[0] + rotatedX, 0.24, chair.position[2] + rotatedZ)
        dummy.rotation.set(0, chair.rotation, 0)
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
        args={[undefined, undefined, placements.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.62, 0.13, 0.58]} />
        <meshStandardMaterial color="#d9c9b2" roughness={0.72} />
      </instancedMesh>
      <instancedMesh
        ref={backRef}
        args={[undefined, undefined, placements.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.62, 0.68, 0.1]} />
        <meshStandardMaterial color="#73513a" roughness={0.58} />
      </instancedMesh>
      <instancedMesh ref={legRef} args={[undefined, undefined, placements.length * 4]} castShadow>
        <boxGeometry args={[0.055, 0.48, 0.055]} />
        <meshStandardMaterial color="#4b3022" metalness={0.12} roughness={0.48} />
      </instancedMesh>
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
            castShadow
            receiveShadow
            position={[0, tableTopY, 0]}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
          >
            <cylinderGeometry args={[dimensions.roundRadius, dimensions.roundRadius, 0.12, 40]} />
            <meshStandardMaterial color="#70472f" roughness={0.4} />
          </mesh>
          <mesh castShadow position={[0, 0.39, 0]}>
            <cylinderGeometry args={[0.12, 0.2, 0.68, 20]} />
            <meshStandardMaterial color="#4c382a" metalness={0.3} roughness={0.42} />
          </mesh>
          <mesh castShadow position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.1, 32]} />
            <meshStandardMaterial color="#57402f" metalness={0.35} roughness={0.42} />
          </mesh>
          <mesh position={[0, tableTopY + 0.065, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.012, 28]} />
            <meshStandardMaterial color="#d3a66e" metalness={0.52} roughness={0.35} />
          </mesh>
        </>
      ) : (
        <>
          <mesh
            castShadow
            receiveShadow
            position={[0, tableTopY, 0]}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
          >
            <boxGeometry args={[dimensions.width, 0.12, dimensions.depth]} />
            <meshStandardMaterial color="#70472f" roughness={0.4} />
          </mesh>
          {[-1, 1].flatMap((xSide) =>
            [-1, 1].map((zSide) => (
              <mesh
                key={`${xSide}-${zSide}`}
                castShadow
                position={[
                  xSide * (dimensions.width / 2 - 0.1),
                  0.37,
                  zSide * (dimensions.depth / 2 - 0.1),
                ]}
              >
                <boxGeometry args={[0.1, 0.72, 0.1]} />
                <meshStandardMaterial color="#4c382a" roughness={0.46} />
              </mesh>
            )),
          )}
          <mesh position={[0, tableTopY - 0.075, 0]}>
            <boxGeometry args={[dimensions.width - 0.16, 0.025, dimensions.depth - 0.16]} />
            <meshStandardMaterial color="#c19159" metalness={0.35} roughness={0.4} />
          </mesh>
        </>
      )}

      <mesh castShadow position={[0, tableTopY + 0.13, 0]}>
        <cylinderGeometry args={[0.045, 0.06, 0.14, 12]} />
        <meshStandardMaterial color="#a8733e" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh castShadow position={[0, tableTopY + 0.24, 0]}>
        <sphereGeometry args={[0.1, 16, 12]} />
        <meshStandardMaterial
          color="#78916c"
          emissive="#33452c"
          emissiveIntensity={0.12}
          roughness={0.85}
        />
      </mesh>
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
