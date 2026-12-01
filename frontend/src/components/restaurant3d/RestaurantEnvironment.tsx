/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Procedural architectural shell and decorative restaurant elements.
 */

import * as THREE from 'three'

import { restaurantLayout } from '@/config/restaurant-layout'

// =========================================================
// FLOOR
// =========================================================

const FLOOR_COLORS = ['#805d43', '#896448', '#75543d', '#8d684a', '#7b5940']

function RestaurantFloor() {
  const { width, depth } = restaurantLayout.scene.dimensions
  const plankWidth = 0.6
  const plankCount = Math.ceil(width / plankWidth)

  return (
    <group>
      <mesh receiveShadow position={[0, -0.16, 0]}>
        <boxGeometry args={[width, 0.3, depth]} />
        <meshStandardMaterial color="#57402f" roughness={0.82} />
      </mesh>

      {Array.from({ length: plankCount }, (_, index) => {
        const x = -width / 2 + plankWidth * (index + 0.5)

        return (
          <mesh key={`floor-plank-${index}`} receiveShadow position={[x, 0.002, 0]}>
            <boxGeometry args={[plankWidth - 0.012, 0.018, depth - 0.04]} />
            <meshStandardMaterial
              color={FLOOR_COLORS[index % FLOOR_COLORS.length]}
              roughness={0.68}
            />
          </mesh>
        )
      })}

      <mesh receiveShadow position={[0, 0.018, 6.85]}>
        <boxGeometry args={[3.4, 0.025, 2.5]} />
        <meshStandardMaterial color="#4d2922" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.032, 6.85]}>
        <boxGeometry args={[3.18, 0.008, 2.28]} />
        <meshStandardMaterial color="#a46a42" roughness={0.9} />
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
          color="#789294"
          metalness={0.22}
          opacity={0.3}
          roughness={0.16}
          side={THREE.DoubleSide}
          transparent
          depthWrite={false}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`window-stile-${side}`} castShadow position={[side * (width / 2), 0, 0]}>
          <boxGeometry args={[0.09, height + 0.12, 0.12]} />
          <meshStandardMaterial color="#4d3628" metalness={0.24} roughness={0.44} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={`window-rail-${side}`} castShadow position={[0, side * (height / 2), 0]}>
          <boxGeometry args={[width + 0.08, 0.09, 0.12]} />
          <meshStandardMaterial color="#4d3628" metalness={0.24} roughness={0.44} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.025]}>
        <boxGeometry args={[0.055, height - 0.14, 0.05]} />
        <meshStandardMaterial color="#79583b" roughness={0.5} />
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
        <meshStandardMaterial color="#c9b9a2" roughness={0.88} />
      </mesh>
      <mesh castShadow receiveShadow position={[wallX, (openingTop + wallHeight) / 2, 0]}>
        <boxGeometry args={[0.26, wallHeight - openingTop, depth]} />
        <meshStandardMaterial color="#c9b9a2" roughness={0.88} />
      </mesh>

      {gaps.map((gap, index) => (
        <mesh
          key={`window-wall-gap-${side}-${index}`}
          castShadow
          receiveShadow
          position={[wallX, (openingFloor + openingTop) / 2, gap.center]}
        >
          <boxGeometry args={[0.32, openingTop - openingFloor, gap.length]} />
          <meshStandardMaterial color="#b4a18a" roughness={0.9} />
        </mesh>
      ))}

      <mesh castShadow position={[wallX + (side === 'left' ? 0.14 : -0.14), 0.62, 0]}>
        <boxGeometry args={[0.16, 1.24, depth]} />
        <meshStandardMaterial color="#684831" roughness={0.62} />
      </mesh>
      <mesh position={[wallX + (side === 'left' ? 0.19 : -0.19), 1.24, 0]}>
        <boxGeometry args={[0.09, 0.08, depth]} />
        <meshStandardMaterial color="#c29663" metalness={0.2} roughness={0.54} />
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
        <meshStandardMaterial color="#c9b9a2" roughness={0.88} />
      </mesh>
      <mesh castShadow position={[0, 0.6, backWallZ + 0.17]}>
        <boxGeometry args={[width - 0.4, 1.2, 0.09]} />
        <meshStandardMaterial color="#684831" roughness={0.62} />
      </mesh>
      <mesh position={[0, 1.22, backWallZ + 0.22]}>
        <boxGeometry args={[width - 0.25, 0.08, 0.1]} />
        <meshStandardMaterial color="#c29663" metalness={0.2} roughness={0.54} />
      </mesh>

      {[-6.75, 6.75].map((x) => (
        <mesh
          key={`front-wall-${x}`}
          castShadow
          receiveShadow
          position={[x, wallHeight / 2, restaurantLayout.scene.dimensions.depth / 2 - 0.05]}
        >
          <boxGeometry args={[10.5, wallHeight, 0.3]} />
          <meshStandardMaterial color="#c9b9a2" roughness={0.88} />
        </mesh>
      ))}

      {[-1.58, 1.58].map((x) => (
        <mesh
          key={`entrance-frame-${x}`}
          castShadow
          position={[x, wallHeight / 2, restaurantLayout.scene.dimensions.depth / 2 - 0.24]}
        >
          <boxGeometry args={[0.14, wallHeight, 0.22]} />
          <meshStandardMaterial color="#533726" roughness={0.46} />
        </mesh>
      ))}

      <mesh castShadow position={[0, 3.9, restaurantLayout.scene.dimensions.depth / 2 - 0.23]}>
        <boxGeometry args={[3.3, 0.2, 0.24]} />
        <meshStandardMaterial color="#533726" roughness={0.46} />
      </mesh>
      <mesh position={[0, 2.18, backWallZ + 0.24]}>
        <boxGeometry args={[5.8, 2.2, 0.08]} />
        <meshStandardMaterial color="#48332a" roughness={0.66} />
      </mesh>
      <mesh position={[0, 2.18, backWallZ + 0.29]}>
        <boxGeometry args={[5.55, 1.96, 0.025]} />
        <meshStandardMaterial color="#b98a59" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.18, backWallZ + 0.31]}>
        <boxGeometry args={[5.35, 1.76, 0.025]} />
        <meshStandardMaterial color="#526653" roughness={0.92} />
      </mesh>
      <mesh position={[-0.55, 2.18, backWallZ + 0.34]} rotation={[0, 0, 0.4]}>
        <boxGeometry args={[1.15, 0.05, 0.04]} />
        <meshStandardMaterial color="#d4ae79" roughness={0.66} />
      </mesh>
      <mesh position={[0.6, 2.18, backWallZ + 0.34]} rotation={[0, 0, -0.55]}>
        <boxGeometry args={[1.35, 0.05, 0.04]} />
        <meshStandardMaterial color="#d4ae79" roughness={0.66} />
      </mesh>
      {[-2.8, 2.8].map((x) => (
        <mesh key={`art-accent-${x}`} position={[x, 2.2, backWallZ + 0.24]}>
          <boxGeometry args={[0.08, 1.7, 0.08]} />
          <meshStandardMaterial color="#d2a66f" metalness={0.35} roughness={0.42} />
        </mesh>
      ))}
    </group>
  )
}

function CeilingBeams() {
  const { width, depth, wallHeight } = restaurantLayout.scene.dimensions
  const beamCount = 7

  return (
    <group>
      {Array.from({ length: beamCount }, (_, index) => {
        const z = -depth / 2 + 1.5 + index * ((depth - 3) / (beamCount - 1))

        return (
          <group key={`ceiling-beam-${index}`} position={[0, wallHeight - 0.1, z]}>
            <mesh castShadow>
              <boxGeometry args={[width, 0.22, 0.28]} />
              <meshStandardMaterial color="#694831" roughness={0.58} />
            </mesh>
            <mesh position={[0, -0.12, 0]}>
              <boxGeometry args={[width, 0.035, 0.31]} />
              <meshStandardMaterial color="#c5965e" metalness={0.25} roughness={0.48} />
            </mesh>
          </group>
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
        <meshStandardMaterial color="#503629" roughness={0.52} />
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
            <meshStandardMaterial color="#81593b" roughness={0.58} />
          </mesh>
        )
      })}
      <mesh castShadow position={[0, 0.61, 0]}>
        <boxGeometry args={[counter.size[0] + 0.22, 0.14, counter.size[2] + 0.18]} />
        <meshStandardMaterial color="#29231e" metalness={0.22} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.69, 0]}>
        <boxGeometry args={[counter.size[0] + 0.24, 0.025, counter.size[2] + 0.2]} />
        <meshStandardMaterial color="#bb8c55" metalness={0.52} roughness={0.34} />
      </mesh>
      <mesh castShadow position={[0, 1.05, -0.22]}>
        <boxGeometry args={[0.9, 0.58, 0.08]} />
        <meshStandardMaterial color="#29231e" roughness={0.38} />
      </mesh>
      <mesh position={[0, 1.06, -0.17]}>
        <boxGeometry args={[0.72, 0.4, 0.025]} />
        <meshStandardMaterial color="#71836c" emissive="#243629" emissiveIntensity={0.25} />
      </mesh>
    </group>
  )
}

function IndoorPlant({ position, scale }: { position: [number, number, number]; scale: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.24, 0.32, 0.5, 24]} />
        <meshStandardMaterial color="#7b4e37" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.53, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.08, 24]} />
        <meshStandardMaterial color="#bd8a5e" roughness={0.6} />
      </mesh>
      <mesh castShadow position={[0, 1.02, 0]}>
        <cylinderGeometry args={[0.035, 0.05, 0.95, 10]} />
        <meshStandardMaterial color="#526a43" roughness={0.86} />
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
                color={index % 2 === 0 ? '#637d4d' : '#82905a'}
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
        <meshStandardMaterial color="#65452e" roughness={0.56} />
      </mesh>
      <mesh position={[0, 3.25, restaurantLayout.scene.dimensions.depth / 2 - 0.18]}>
        <boxGeometry args={[2.04, 0.035, 0.025]} />
        <meshStandardMaterial color="#f0c77e" emissive="#9e6125" emissiveIntensity={0.65} />
      </mesh>
      <mesh castShadow position={[0, 2.4, restaurantLayout.scene.dimensions.depth / 2 - 0.4]}>
        <boxGeometry args={[0.11, 0.92, 0.12]} />
        <meshStandardMaterial color="#533726" roughness={0.46} />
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
