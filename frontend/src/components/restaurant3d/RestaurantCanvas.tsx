/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Lazy-mounted React Three Fiber canvas for the dining room.
 */

import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'

import { restaurantLayout } from '@/config/restaurant-layout'
import { BISTRO_PALETTE } from '@/config/restaurant-theme'
import { RestaurantScene } from '@/components/restaurant3d/RestaurantScene'
import type { CameraFocusTarget } from '@/components/restaurant3d/CameraFocusController'
import type { RestaurantTableWithAvailability } from '@/types/table'

// =========================================================
// CANVAS
// =========================================================

interface RestaurantCanvasProps {
  tables: readonly RestaurantTableWithAvailability[]
  selectedTableId: string | null
  focusTarget: CameraFocusTarget | null
  tableLabelElements: ReadonlyMap<string, HTMLDivElement>
  onTableSelect: (tableId: string) => void
  onFocusError: (message: string | null) => void
}

export function RestaurantCanvas({
  tables,
  selectedTableId,
  focusTarget,
  tableLabelElements,
  onTableSelect,
  onFocusError,
}: RestaurantCanvasProps) {
  const camera = restaurantLayout.scene.camera

  return (
    <Canvas
      shadows="variance"
      aria-label="Modern casual restaurant 3D environment"
      camera={{
        fov: 72,
        far: 55,
        near: 0.1,
        position: camera.startPosition,
        rotation: camera.startRotation,
      }}
      dpr={[1, 1.5]}
      fallback={
        <div
          className="grid h-full place-items-center p-8 text-center"
          style={{ backgroundColor: BISTRO_PALETTE.wall, color: BISTRO_PALETTE.charcoal }}
        >
          This browser could not create a WebGL context. Try an up-to-date desktop browser with
          hardware acceleration enabled.
        </div>
      }
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.04
        gl.outputColorSpace = THREE.SRGBColorSpace
      }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <RestaurantScene
        tables={tables}
        selectedTableId={selectedTableId}
        focusTarget={focusTarget}
        tableLabelElements={tableLabelElements}
        onTableSelect={onTableSelect}
        onFocusError={onFocusError}
      />
    </Canvas>
  )
}
