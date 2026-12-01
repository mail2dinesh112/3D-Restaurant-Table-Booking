/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Tests for local table selection synchronization.
 */

import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { restaurantLayout } from '@/config/restaurant-layout'
import { useTableSelection } from '@/hooks/useTableSelection'

// =========================================================
// TABLE SELECTION
// =========================================================

describe('useTableSelection', () => {
  it('synchronizes the selected table and clears it when the details panel closes', () => {
    const firstTable = restaurantLayout.tables[0]
    const secondTable = restaurantLayout.tables[1]

    if (!firstTable || !secondTable) {
      throw new Error('Expected at least two restaurant tables.')
    }

    const { result } = renderHook(() => useTableSelection())

    act(() => result.current.selectTable(firstTable.id))
    expect(result.current.selectedTableId).toBe(firstTable.id)
    expect(result.current.selectedTable).toEqual(firstTable)

    act(() => result.current.selectTable(firstTable.id))
    expect(result.current.selectedTableId).toBe(firstTable.id)

    act(() => result.current.selectTable(secondTable.id))
    expect(result.current.selectedTable).toEqual(secondTable)

    act(() => result.current.clearSelection())
    expect(result.current.selectedTableId).toBeNull()
    expect(result.current.selectedTable).toBeNull()
  })
})
