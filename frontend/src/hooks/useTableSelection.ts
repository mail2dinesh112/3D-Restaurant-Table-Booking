/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Local selection state shared by the scene and details panel.
 */

import { useCallback, useMemo, useState } from 'react'

import { restaurantLayout } from '@/config/restaurant-layout'
import type { RestaurantTable } from '@/schemas/restaurant-layout.schema'

// =========================================================
// TABLE SELECTION
// =========================================================

interface TableSelectionState<TTable extends RestaurantTable> {
  selectedTable: TTable | null
  selectedTableId: string | null
  selectTable: (tableId: RestaurantTable['id']) => void
  clearSelection: () => void
}

export function useTableSelection(): TableSelectionState<RestaurantTable>
export function useTableSelection<TTable extends RestaurantTable>(
  tables: readonly TTable[],
): TableSelectionState<TTable>
export function useTableSelection<TTable extends RestaurantTable>(tables?: readonly TTable[]) {
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const sourceTables = tables ?? restaurantLayout.tables

  const selectedTable = useMemo(
    () => sourceTables.find((table) => table.id === selectedTableId) ?? null,
    [selectedTableId, sourceTables],
  )

  const selectTable = useCallback((tableId: RestaurantTable['id']) => {
    setSelectedTableId((currentTableId) => (currentTableId === tableId ? currentTableId : tableId))
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedTableId(null)
  }, [])

  return {
    selectedTable,
    selectedTableId,
    selectTable,
    clearSelection,
  }
}
