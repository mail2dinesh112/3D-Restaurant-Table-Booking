/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Procedural architectural shell and decorative restaurant elements.
 */

import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

import { restaurantLayout } from '@/config/restaurant-layout'
import { BISTRO_PALETTE } from '@/config/restaurant-theme'

// =========================================================
// FLOOR
// =========================================================

const FLOOR_COLORS = [BISTRO_PALETTE.floor, '#A39887', '#B0A28F', '#A79A88']
const FLOOR_PLANK_WIDTH = 0.38
const FLOOR_PLANK_LENGTH = 1.65
const FLOOR_PLANK_GAP = 0.018

interface FloorPlank {
  position: [number, number, number]
  scale: [number, number, number]
  color: string
}

function createFloorPlanks(width: number, depth: number): FloorPlank[] {
  const planks: FloorPlank[] = []
  const rowCount = Math.ceil(depth / FLOOR_PLANK_WIDTH)

  for (let row = 0; row < rowCount; row += 1) {
    const rowStart = -depth / 2 + row * FLOOR_PLANK_WIDTH
    const rowDepth = Math.min(FLOOR_PLANK_WIDTH, depth - row * FLOOR_PLANK_WIDTH)
    const stagger = row % 2 === 0 ? 0 : FLOOR_PLANK_LENGTH / 2
    let segment = 0

    for (
      let start = -width / 2 - stagger;
      start < width / 2;
      start += FLOOR_PLANK_LENGTH, segment += 1
    ) {
      const clippedStart = Math.max(start, -width / 2)
      const clippedEnd = Math.min(start + FLOOR_PLANK_LENGTH, width / 2)
      const plankLength = clippedEnd - clippedStart

      if (plankLength <= FLOOR_PLANK_GAP) {
        continue
      }

      planks.push({
        position: [(clippedStart + clippedEnd) / 2, 0.001, rowStart + rowDepth / 2],
        scale: [plankLength - FLOOR_PLANK_GAP, 0.024, rowDepth - FLOOR_PLANK_GAP],
        color: FLOOR_COLORS[(row * 7 + segment * 3) % FLOOR_COLORS.length] ?? BISTRO_PALETTE.floor,
      })
    }
  }

  return planks
}

function RestaurantFloor() {
  const { width, depth } = restaurantLayout.scene.dimensions
  const plankRef = useRef<THREE.InstancedMesh>(null)
  const planks = useMemo(() => createFloorPlanks(width, depth), [depth, width])

  useLayoutEffect(() => {
    const mesh = plankRef.current
    if (!mesh) {
      return
    }

    const dummy = new THREE.Object3D()
    const color = new THREE.Color()

    planks.forEach((plank, index) => {
      dummy.position.set(...plank.position)
      dummy.scale.set(...plank.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
      mesh.setColorAt(index, color.set(plank.color))
    })

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true
    }
    mesh.computeBoundingSphere()
  }, [planks])

  return (
    <group>
      <mesh receiveShadow position={[0, -0.16, 0]}>
        <boxGeometry args={[width, 0.3, depth]} />
        <meshStandardMaterial color={BISTRO_PALETTE.floorSeam} roughness={0.9} />
      </mesh>

      <instancedMesh ref={plankRef} args={[undefined, undefined, planks.length]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.84} />
      </instancedMesh>

      <mesh receiveShadow position={[0, 0.016, 6.85]}>
        <boxGeometry args={[3.45, 0.018, 2.55]} />
        <meshStandardMaterial color={BISTRO_PALETTE.limestone} roughness={0.9} />
      </mesh>
      <mesh receiveShadow position={[0, 0.029, 6.85]}>
        <boxGeometry args={[3.28, 0.012, 2.38]} />
        <meshStandardMaterial color={BISTRO_PALETTE.olive} roughness={0.92} />
      </mesh>
    </group>
  )
}

// =========================================================
// WINDOWS AND WALLS
// =========================================================

function WindowPanel({ window }: { window: (typeof restaurantLayout.windows)[number] }) {
  const rotation = window.wall === 'left' ? Math.PI / 2 : -Math.PI / 2
  const [width, height] = window.size

  return (
    <group position={window.position} rotation={[0, rotation, 0]}>
      <mesh>
        <boxGeometry args={[width - 0.12, height - 0.12, 0.035]} />
        <meshStandardMaterial
          color={BISTRO_PALETTE.glass}
          metalness={0.08}
          opacity={0.28}
          roughness={0.28}
          side={THREE.DoubleSide}
          transparent
          depthWrite={false}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`window-stile-${side}`} castShadow position={[side * (width / 2), 0, 0]}>
          <boxGeometry args={[0.09, height + 0.12, 0.12]} />
          <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.62} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={`window-rail-${side}`} castShadow position={[0, side * (height / 2), 0]}>
          <boxGeometry args={[width + 0.08, 0.09, 0.12]} />
          <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.62} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.025]}>
        <boxGeometry args={[0.055, height - 0.14, 0.05]} />
        <meshStandardMaterial color={BISTRO_PALETTE.limestone} roughness={0.72} />
      </mesh>
    </group>
  )
}

function SideWall({ side }: { side: 'left' | 'right' }) {
  const { depth, wallHeight } = restaurantLayout.scene.dimensions
  const wallX =
    side === 'left'
      ? -restaurantLayout.scene.dimensions.width / 2 + 0.12
      : restaurantLayout.scene.dimensions.width / 2 - 0.12
  const windows = restaurantLayout.windows
    .filter((window) => window.wall === side)
    .slice()
    .sort((left, right) => left.position[2] - right.position[2])
  const openingFloor = 1.25
  const openingTop = 3.05
  const wallStart = -depth / 2
  const wallEnd = depth / 2
  const gaps: Array<{ center: number; length: number }> = []
  let gapStart = wallStart

  windows.forEach((window) => {
    const windowStart = window.position[2] - window.size[0] / 2
    const windowEnd = window.position[2] + window.size[0] / 2
    gaps.push({ center: (gapStart + windowStart) / 2, length: windowStart - gapStart })
    gapStart = windowEnd
  })
  gaps.push({ center: (gapStart + wallEnd) / 2, length: wallEnd - gapStart })

  return (
    <group>
      <mesh castShadow receiveShadow position={[wallX, openingFloor / 2, 0]}>
        <boxGeometry args={[0.26, openingFloor, depth]} />
        <meshStandardMaterial color={BISTRO_PALETTE.limestone} roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[wallX, (openingTop + wallHeight) / 2, 0]}>
        <boxGeometry args={[0.26, wallHeight - openingTop, depth]} />
        <meshStandardMaterial color={BISTRO_PALETTE.wall} roughness={0.9} />
      </mesh>

      {gaps.map((gap, index) => (
        <mesh
          key={`window-wall-gap-${side}-${index}`}
          castShadow
          receiveShadow
          position={[wallX, (openingFloor + openingTop) / 2, gap.center]}
        >
          <boxGeometry args={[0.32, openingTop - openingFloor, gap.length]} />
          <meshStandardMaterial color={BISTRO_PALETTE.wall} roughness={0.92} />
        </mesh>
      ))}

      <mesh castShadow position={[wallX + (side === 'left' ? 0.14 : -0.14), 0.1, 0]}>
        <boxGeometry args={[0.16, 0.2, depth]} />
        <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.72} />
      </mesh>
      <mesh position={[wallX + (side === 'left' ? 0.19 : -0.19), 1.24, 0]}>
        <boxGeometry args={[0.055, 0.035, depth]} />
        <meshStandardMaterial color={BISTRO_PALETTE.brass} metalness={0.38} roughness={0.58} />
      </mesh>

      {windows.map((window) => (
        <WindowPanel key={window.id} window={window} />
      ))}
    </group>
  )
}

function EntranceAndBackWalls() {
  const { depth, width, wallHeight } = restaurantLayout.scene.dimensions
  const backWallZ = -depth / 2

  return (
    <group>
      <mesh castShadow receiveShadow position={[0, wallHeight / 2, backWallZ]}>
        <boxGeometry args={[width, wallHeight, 0.3]} />
        <meshStandardMaterial color={BISTRO_PALETTE.wall} roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, 0.6, backWallZ + 0.17]}>
        <boxGeometry args={[width - 0.4, 1.2, 0.09]} />
        <meshStandardMaterial color={BISTRO_PALETTE.limestone} roughness={0.86} />
      </mesh>
      <mesh position={[0, 1.22, backWallZ + 0.22]}>
        <boxGeometry args={[width - 0.25, 0.08, 0.1]} />
        <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.64} />
      </mesh>

      {[-6.75, 6.75].map((x) => (
        <mesh
          key={`front-wall-${x}`}
          castShadow
          receiveShadow
          position={[x, wallHeight / 2, restaurantLayout.scene.dimensions.depth / 2 - 0.05]}
        >
          <boxGeometry args={[10.5, wallHeight, 0.3]} />
          <meshStandardMaterial color={BISTRO_PALETTE.wall} roughness={0.9} />
        </mesh>
      ))}

      {[-1.58, 1.58].map((x) => (
        <mesh
          key={`entrance-frame-${x}`}
          castShadow
          position={[x, wallHeight / 2, restaurantLayout.scene.dimensions.depth / 2 - 0.24]}
        >
          <boxGeometry args={[0.14, wallHeight, 0.22]} />
          <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.64} />
        </mesh>
      ))}

      <mesh castShadow position={[0, 3.9, restaurantLayout.scene.dimensions.depth / 2 - 0.23]}>
        <boxGeometry args={[3.3, 0.2, 0.24]} />
        <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.64} />
      </mesh>
      <mesh position={[0, 2.18, backWallZ + 0.24]}>
        <boxGeometry args={[5.8, 2.2, 0.08]} />
        <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.72} />
      </mesh>
      <mesh position={[0, 2.18, backWallZ + 0.29]}>
        <boxGeometry args={[5.55, 1.96, 0.025]} />
        <meshStandardMaterial color={BISTRO_PALETTE.brass} metalness={0.24} roughness={0.68} />
      </mesh>
      <mesh position={[0, 2.18, backWallZ + 0.31]}>
        <boxGeometry args={[5.35, 1.76, 0.025]} />
        <meshStandardMaterial color={BISTRO_PALETTE.ivory} roughness={0.92} />
      </mesh>
      <mesh position={[-0.55, 2.18, backWallZ + 0.34]} rotation={[0, 0, 0.4]}>
        <boxGeometry args={[1.15, 0.05, 0.04]} />
        <meshStandardMaterial color={BISTRO_PALETTE.olive} roughness={0.84} />
      </mesh>
      <mesh position={[0.6, 2.18, backWallZ + 0.34]} rotation={[0, 0, -0.55]}>
        <boxGeometry args={[1.35, 0.05, 0.04]} />
        <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.72} />
      </mesh>
      {[-2.8, 2.8].map((x) => (
        <mesh key={`art-accent-${x}`} position={[x, 2.2, backWallZ + 0.24]}>
          <boxGeometry args={[0.08, 1.7, 0.08]} />
          <meshStandardMaterial color={BISTRO_PALETTE.limestone} roughness={0.84} />
        </mesh>
      ))}
    </group>
  )
}

function CeilingBeams() {
  const { width, depth, wallHeight } = restaurantLayout.scene.dimensions

  return (
    <group>
      <mesh receiveShadow position={[0, wallHeight + 0.08, 0]}>
        <boxGeometry args={[width, 0.14, depth]} />
        <meshStandardMaterial color={BISTRO_PALETTE.ivory} roughness={0.96} />
      </mesh>
      {[-1, 0, 1].map((index) => {
        const z = index * (depth / 3)
        return (
          <mesh key={`ceiling-beam-${index}`} castShadow position={[0, wallHeight - 0.12, z]}>
            <boxGeometry args={[width, 0.14, 0.16]} />
            <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.74} />
          </mesh>
        )
      })}
    </group>
  )
}

// =========================================================
// RECEPTION AND DECOR
// =========================================================

function ReceptionCounter() {
  const counter = restaurantLayout.colliders.find((collider) => collider.id === 'reception-counter')

  if (!counter) {
    return null
  }

  return (
    <group position={counter.position}>
      <mesh castShadow receiveShadow position={[0, -0.05, 0]}>
        <boxGeometry args={[counter.size[0], 1.18, counter.size[2]]} />
        <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.64} />
      </mesh>
      {Array.from({ length: 14 }, (_, index) => {
        const x = -counter.size[0] / 2 + 0.15 + index * ((counter.size[0] - 0.3) / 13)

        return (
          <mesh
            key={`counter-slat-${index}`}
            castShadow
            position={[x, -0.04, counter.size[2] / 2 + 0.012]}
          >
            <boxGeometry args={[0.055, 1.02, 0.04]} />
            <meshStandardMaterial color="#624A3D" roughness={0.72} />
          </mesh>
        )
      })}
      <mesh castShadow position={[0, 0.61, 0]}>
        <boxGeometry args={[counter.size[0] + 0.22, 0.14, counter.size[2] + 0.18]} />
        <meshStandardMaterial color={BISTRO_PALETTE.charcoal} metalness={0.08} roughness={0.52} />
      </mesh>
      <mesh position={[0, 0.69, 0]}>
        <boxGeometry args={[counter.size[0] + 0.24, 0.025, counter.size[2] + 0.2]} />
        <meshStandardMaterial color={BISTRO_PALETTE.brass} metalness={0.42} roughness={0.54} />
      </mesh>
      <mesh castShadow position={[0, 1.05, -0.22]}>
        <boxGeometry args={[0.9, 0.58, 0.08]} />
        <meshStandardMaterial color={BISTRO_PALETTE.charcoal} roughness={0.58} />
      </mesh>
      <mesh position={[0, 1.06, -0.17]}>
        <boxGeometry args={[0.72, 0.4, 0.025]} />
        <meshStandardMaterial color={BISTRO_PALETTE.olive} roughness={0.86} />
      </mesh>
    </group>
  )
}

function IndoorPlant({ position, scale }: { position: [number, number, number]; scale: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.24, 0.32, 0.5, 24]} />
        <meshStandardMaterial color={BISTRO_PALETTE.limestone} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.53, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.08, 24]} />
        <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.74} />
      </mesh>
      <mesh castShadow position={[0, 1.02, 0]}>
        <cylinderGeometry args={[0.035, 0.05, 0.95, 10]} />
        <meshStandardMaterial color={BISTRO_PALETTE.olive} roughness={0.88} />
      </mesh>
      {Array.from({ length: 9 }, (_, index) => {
        const angle = (index / 9) * Math.PI * 2
        const height = 0.78 + (index % 3) * 0.2
        const x = Math.cos(angle) * (0.24 + (index % 2) * 0.1)
        const z = Math.sin(angle) * (0.24 + (index % 2) * 0.1)

        return (
          <group key={`leaf-${index}`} position={[x, height, z]} rotation={[0, -angle, 0]}>
            <mesh castShadow rotation={[0.2, 0, -0.38]}>
              <sphereGeometry args={[0.19, 12, 8]} />
              <meshStandardMaterial
                color={index % 2 === 0 ? BISTRO_PALETTE.foliage : BISTRO_PALETTE.foliageLight}
                roughness={0.82}
              />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

function LobbyDetails() {
  return (
    <group>
      <mesh castShadow position={[0, 3.25, restaurantLayout.scene.dimensions.depth / 2 - 0.23]}>
        <boxGeometry args={[2.3, 0.48, 0.07]} />
        <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.72} />
      </mesh>
      <mesh position={[0, 3.25, restaurantLayout.scene.dimensions.depth / 2 - 0.18]}>
        <boxGeometry args={[2.04, 0.035, 0.025]} />
        <meshStandardMaterial
          color={BISTRO_PALETTE.ivory}
          emissive={BISTRO_PALETTE.ivory}
          emissiveIntensity={0.12}
        />
      </mesh>
      <mesh castShadow position={[0, 2.4, restaurantLayout.scene.dimensions.depth / 2 - 0.4]}>
        <boxGeometry args={[0.11, 0.92, 0.12]} />
        <meshStandardMaterial color={BISTRO_PALETTE.walnut} roughness={0.72} />
      </mesh>
      {restaurantLayout.plants.map((plant) => (
        <IndoorPlant key={plant.id} position={plant.position} scale={plant.scale} />
      ))}
    </group>
  )
}

// =========================================================
// ARCHITECTURAL ENVIRONMENT
// =========================================================

export function RestaurantEnvironment() {
  return (
    <group>
      <RestaurantFloor />
      <SideWall side="left" />
      <SideWall side="right" />
      <EntranceAndBackWalls />
      <CeilingBeams />
      <ReceptionCounter />
      <LobbyDetails />
    </group>
  )
}
