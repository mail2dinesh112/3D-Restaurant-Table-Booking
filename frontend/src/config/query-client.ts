/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : TanStack Query client configuration.
 */

import { QueryClient } from '@tanstack/react-query'

// =========================================================
// FACTORY
// =========================================================

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Booking data is short-lived: never trust a cache for long.
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  })
}

// =========================================================
// APPLICATION CLIENT
// =========================================================

export const queryClient = createQueryClient()
