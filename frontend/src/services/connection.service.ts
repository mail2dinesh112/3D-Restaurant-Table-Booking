/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Backend connectivity probe.
 *
 * The existing backend exposes no health route, so a lightweight existing
 * endpoint is reused (Swagger's OpenAPI document by default). The path is
 * configurable via VITE_API_HEALTH_PATH and can be switched to /api/health
 * once that route is approved and added (see docs/PRD-AMENDMENTS.md).
 */

import { apiConfig, resolveApiBaseUrl } from '@/config/env'
import { apiClient } from '@/services/api-client'
import { ApiError } from '@/services/api-error'
import type { ApiConnectionResult } from '@/types/api'

interface CheckApiConnectionOptions {
  baseUrl?: string | null
  signal?: AbortSignal
}

// =========================================================
// CONNECTION CHECK
// =========================================================

export async function checkApiConnection(
  options: CheckApiConnectionOptions = {},
): Promise<ApiConnectionResult> {
  const baseUrl = resolveApiBaseUrl(options.baseUrl)
  const probePath = apiConfig.healthPath
  const startedAt = performance.now()

  try {
    const response = await apiClient.get(probePath, {
      baseURL: baseUrl,
      signal: options.signal,
      // A 404/500 still proves the server answered; only network failure throws.
      validateStatus: () => true,
    })

    const latencyMs = Math.round(performance.now() - startedAt)
    const isConnected = response.status >= 200 && response.status < 300

    return {
      status: isConnected ? 'connected' : 'unavailable',
      baseUrl,
      probePath,
      httpStatus: response.status,
      latencyMs,
      checkedAt: new Date().toISOString(),
      message: isConnected ? null : `The backend responded with HTTP ${response.status}.`,
    }
  } catch (error) {
    const latencyMs = Math.round(performance.now() - startedAt)

    return {
      status: 'unavailable',
      baseUrl,
      probePath,
      httpStatus: null,
      latencyMs,
      checkedAt: new Date().toISOString(),
      message:
        error instanceof ApiError
          ? error.message
          : 'Unable to reach the backend. Confirm the API server is running.',
    }
  }
}
