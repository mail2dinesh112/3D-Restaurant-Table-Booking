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
        <cylinderGeometry args={[roundRadius + 0.065, roundRadius + 0.065, 0.025, 48]} />
      ) : (
        <boxGeometry args={[width + 0.08, 0.025, depth + 0.08]} />
      )}
      <meshStandardMaterial
        color={style.color}
        emissive={style.color}
        emissiveIntensity={selected ? 0.62 : hovered ? 0.28 : 0.1}
        metalness={0.04}
        roughness={0.5}
      />
    </mesh>
  )
}
