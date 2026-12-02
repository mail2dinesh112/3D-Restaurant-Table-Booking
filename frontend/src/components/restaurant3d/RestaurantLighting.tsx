/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Warm layered lighting for the restaurant interior.
 */

import * as THREE from 'three'

import { restaurantLayout } from '@/config/restaurant-layout'
import { BISTRO_PALETTE } from '@/config/restaurant-theme'

// =========================================================
// LIGHTING
// =========================================================

export function RestaurantLighting() {
  return (
    <>
      <hemisphereLight args={['#FFF8EC', '#777B60', 0.72]} />
      <ambientLight color={BISTRO_PALETTE.ivory} intensity={0.52} />

      <directionalLight
        castShadow
        color="#FFF0D7"
        intensity={1.15}
        position={[-5, 9, 6]}
        shadow-bias={-0.00015}
        shadow-camera-bottom={-12}
        shadow-camera-far={28}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={12}
        shadow-mapSize={[1024, 1024]}
      />

      {restaurantLayout.pendants.map((pendant) => (
        <group key={pendant.id} position={pendant.position}>
          <mesh castShadow position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.42, 12]} />
            <meshStandardMaterial
              color={BISTRO_PALETTE.charcoal}
              metalness={0.28}
              roughness={0.56}
            />
          </mesh>
          <mesh castShadow position={[0, -0.08, 0]}>
            <cylinderGeometry args={[0.2, 0.48, 0.36, 24, 1, true]} />
            <meshStandardMaterial
              color={BISTRO_PALETTE.brass}
              metalness={0.36}
              roughness={0.58}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -0.25, 0]}>
            <sphereGeometry args={[0.11, 16, 12]} />
            <meshStandardMaterial
              color="#FFF5E3"
              emissive="#FFE6B9"
              emissiveIntensity={0.75}
              roughness={0.25}
            />
          </mesh>
          <pointLight
            color="#FFE7C7"
            decay={2}
            distance={7}
            intensity={2.6}
            position={[0, -0.2, 0]}
          />
        </group>
      ))}
    </>
  )
}
