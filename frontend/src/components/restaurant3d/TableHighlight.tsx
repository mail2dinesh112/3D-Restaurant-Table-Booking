/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Thin centralized status ring under each tabletop.
 */

import { TABLE_STATUS_STYLES } from '@/config/table-status'
import type { TableAvailabilityStatus } from '@/types/table'

// =========================================================
// TABLE HIGHLIGHT
// =========================================================

interface TableHighlightProps {
  width: number
  depth: number
  roundRadius?: number
  status: TableAvailabilityStatus
  selected: boolean
  hovered: boolean
}

export function TableHighlight({
  width,
  depth,
  roundRadius,
  status,
  selected,
  hovered,
}: TableHighlightProps) {
  const displayStatus = selected ? 'SELECTED' : status
  const style = TABLE_STATUS_STYLES[displayStatus]

  return (
    <mesh castShadow={false} position={[0, 0.69, 0]}>
      {roundRadius ? (
        <cylinderGeometry args={[roundRadius + 0.075, roundRadius + 0.075, 0.035, 40]} />
      ) : (
        <boxGeometry args={[width + 0.09, 0.035, depth + 0.09]} />
      )}
      <meshStandardMaterial
        color={style.color}
        emissive={style.color}
        emissiveIntensity={selected ? 0.95 : hovered ? 0.55 : 0.28}
        metalness={0.12}
        roughness={0.34}
      />
    </mesh>
  )
}
