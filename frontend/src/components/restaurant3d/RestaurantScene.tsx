/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Composition of the restaurant environment and furniture.
 */

import { useMemo, useRef } from 'react'

import { CameraFocusController } from '@/components/restaurant3d/CameraFocusController'
import type { CameraFocusTarget } from '@/components/restaurant3d/CameraFocusController'
import { BISTRO_PALETTE } from '@/config/restaurant-theme'
import { RestaurantEnvironment } from '@/components/restaurant3d/RestaurantEnvironment'
import { RestaurantFurniture } from '@/components/restaurant3d/RestaurantFurniture'
import { RestaurantLighting } from '@/components/restaurant3d/RestaurantLighting'
import { FirstPersonControls } from '@/components/restaurant3d/FirstPersonControls'
import { TableLabelProjector } from '@/components/restaurant3d/TableLabelProjector'
import { createRestaurantColliders } from '@/components/restaurant3d/restaurant-collisions'
import type { RestaurantTableWithAvailability } from '@/types/table'

// =========================================================
// SCENE
// =========================================================

interface RestaurantSceneProps {
  tables: readonly RestaurantTableWithAvailability[]
  selectedTableId: string | null
  focusTarget: CameraFocusTarget | null
  tableLabelElements: ReadonlyMap<string, HTMLDivElement>
  onTableSelect: (tableId: string) => void
  onFocusError: (message: string | null) => void
}

export function RestaurantScene({
  tables,
  selectedTableId,
  focusTarget,
  tableLabelElements,
  onTableSelect,
  onFocusError,
}: RestaurantSceneProps) {
  const navigationLockRef = useRef(false)
  const visibleTables = useMemo(
    () => tables.filter((table) => table.isActive && table.status !== 'TOO_SMALL'),
    [tables],
  )
  const colliders = useMemo(() => createRestaurantColliders(visibleTables), [visibleTables])

  return (
    <>
      <color attach="background" args={[BISTRO_PALETTE.limestone]} />
      <fog attach="fog" args={[BISTRO_PALETTE.limestone, 28, 52]} />
      <RestaurantLighting />
      <RestaurantEnvironment />
      <RestaurantFurniture
        tables={tables}
        selectedTableId={selectedTableId}
        onTableSelect={onTableSelect}
      />
      <FirstPersonControls navigationLockRef={navigationLockRef} colliders={colliders} />
      <CameraFocusController
        focusTarget={focusTarget}
        navigationLockRef={navigationLockRef}
        onFocusError={onFocusError}
        colliders={colliders}
      />
      <TableLabelProjector labelElements={tableLabelElements} />
    </>
  )
}
