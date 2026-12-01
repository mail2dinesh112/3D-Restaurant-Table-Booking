/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Server-state hook for the backend connection probe.
 */

import { useQuery } from '@tanstack/react-query'

import { resolveApiBaseUrl } from '@/config/env'
import { checkApiConnection } from '@/services/connection.service'
import { useAppStore } from '@/store/app.store'
import type { ApiConnectionResult, ApiConnectionStatus } from '@/types/api'

// =========================================================
// QUERY KEYS
// =========================================================

export const apiConnectionQueryRoot = ['api-connection'] as const

export const apiConnectionQueryKey = (baseUrl: string) =>
  [...apiConnectionQueryRoot, baseUrl] as const

// =========================================================
// HOOK
// =========================================================

export interface UseApiConnectionResult {
  status: ApiConnectionStatus
  result: ApiConnectionResult | undefined
  baseUrl: string
  isFetching: boolean
  isUsingOverride: boolean
  refetch: () => void
}

export function useApiConnection(): UseApiConnectionResult {
  const apiBaseUrlOverride = useAppStore((state) => state.apiBaseUrlOverride)
  const baseUrl = resolveApiBaseUrl(apiBaseUrlOverride)

  const query = useQuery({
    queryKey: apiConnectionQueryKey(baseUrl),
    queryFn: ({ signal }) => checkApiConnection({ baseUrl, signal }),
    staleTime: 10_000,
    retry: 0,
    refetchInterval: 30_000,
  })

  const status: ApiConnectionStatus = query.isPending
    ? 'loading'
    : (query.data?.status ?? 'unavailable')

  return {
    status,
    result: query.data,
    baseUrl,
    isFetching: query.isFetching,
    isUsingOverride: apiBaseUrlOverride !== null,
    refetch: () => {
      void query.refetch()
    },
  }
}
