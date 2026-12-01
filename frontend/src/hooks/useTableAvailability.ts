/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : TanStack Query hook for restaurant table availability.
 */

import { useQuery } from '@tanstack/react-query'

import { getTableAvailability } from '@/services/table-availability.service'
import type { AvailabilityRequest } from '@/services/reservation-api'

// =========================================================
// QUERY
// =========================================================

export const tableAvailabilityQueryKey = ['table-availability'] as const

export function useTableAvailability(request: AvailabilityRequest | null) {
  return useQuery({
    queryKey: [...tableAvailabilityQueryKey, request],
    queryFn: () => {
      if (!request) {
        throw new Error('Availability cannot load before reservation preferences are ready.')
      }

      return getTableAvailability(request)
    },
    enabled: request !== null,
    staleTime: 10_000,
    retry: 1,
    placeholderData: request ? (previousData) => previousData : undefined,
  })
}
