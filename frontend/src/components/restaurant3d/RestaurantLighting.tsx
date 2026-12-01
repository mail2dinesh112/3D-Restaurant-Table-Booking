/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Warm layered lighting for the restaurant interior.
 */

import * as THREE from 'three'

import { restaurantLayout } from '@/config/restaurant-layout'

// =========================================================
// LIGHTING
// =========================================================

export function RestaurantLighting() {
  return (
    <>
      <hemisphereLight args={['#fff1d7', '#382a25', 0.8]} />
      <ambientLight color="#f4dfc2" intensity={0.35} />

      <directionalLight
        castShadow
        color="#ffe7bd"
        intensity={1.6}
        position={[-5, 9, 6]}
        shadow-bias={-0.00015}
        shadow-camera-bottom={-12}
        shadow-camera-far={28}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={12}
        shadow-mapSize={[1536, 1536]}
      />

      {restaurantLayout.pendants.map((pendant) => (
        <group key={pendant.id} position={pendant.position}>
          <mesh castShadow position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.42, 12]} />
            <meshStandardMaterial color="#34251d" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh castShadow position={[0, -0.08, 0]}>
            <cylinderGeometry args={[0.48, 0.2, 0.36, 24, 1, true]} />
            <meshStandardMaterial
              color="#a7682e"
              emissive="#d88535"
              emissiveIntensity={0.22}
              metalness={0.45}
              roughness={0.32}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -0.25, 0]}>
            <sphereGeometry args={[0.11, 16, 12]} />
            <meshStandardMaterial
              color="#fff0ca"
              emissive="#ffc76d"
              emissiveIntensity={2.2}
              roughness={0.25}
            />
          </mesh>
          <pointLight
            color="#ffca7c"
            decay={2}
            distance={8}
            intensity={12}
            position={[0, -0.2, 0]}
          />
        </group>
      ))}
    </>
  )
}
