/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Centralised Axios client for the existing FastAPI backend.
 */

import axios, { type AxiosInstance } from 'axios'

import { apiConfig, resolveApiBaseUrl } from '@/config/env'
import { ApiError } from '@/services/api-error'
import { useAppStore } from '@/store/app.store'
import type { ApiErrorEnvelope } from '@/types/api'

// =========================================================
// ERROR MAPPING
// =========================================================

interface ExtractedError {
  message: string | null
  code: string | null
}

/**
 * Supports both envelopes:
 *   {"message": "...", "code": "..."}          (current backend style)
 *   {"error": {"message": "...", "code": "..."}} (defensive fallback)
 */
function extractErrorPayload(data: unknown): ExtractedError {
  if (typeof data !== 'object' || data === null) {
    return { message: null, code: null }
  }

  const payload = data as ApiErrorEnvelope
  const nested = payload.error ?? null

  const message =
    typeof payload.message === 'string'
      ? payload.message
      : typeof nested?.message === 'string'
        ? nested.message
        : null

  const code =
    typeof payload.code === 'string'
      ? payload.code
      : typeof nested?.code === 'string'
        ? nested.code
        : null

  return { message, code }
}

function mapAxiosError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) {
    return new ApiError('Unexpected client error.', { code: 'CLIENT_ERROR' })
  }

  if (error.response) {
    const extracted = extractErrorPayload(error.response.data)

    return new ApiError(extracted.message ?? `Request failed with HTTP ${error.response.status}.`, {
      status: error.response.status,
      code: extracted.code,
      details: error.response.data,
    })
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return new ApiError('The backend took too long to respond.', { code: 'TIMEOUT' })
  }

  if (error.code === 'ERR_CANCELED') {
    return new ApiError('Request cancelled.', { code: 'CANCELLED' })
  }

  return new ApiError('Unable to reach the backend. Confirm the API server is running.', {
    code: 'NETWORK_ERROR',
  })
}

// =========================================================
// FACTORY
// =========================================================

export function createApiClient(baseUrl?: string): AxiosInstance {
  const client = axios.create({
    baseURL: resolveApiBaseUrl(baseUrl),
    timeout: apiConfig.timeoutMs,
    headers: {
      Accept: 'application/json',
    },
  })

  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => Promise.reject(mapAxiosError(error)),
  )

  return client
}

/**
 * Default client used by every feature service.
 * Environment-independent modules import this instance; the development
 * override is applied by passing an explicit base URL to createApiClient.
 */
export const apiClient = createApiClient()

apiClient.interceptors.request.use((config) => {
  if (config.baseURL === apiClient.defaults.baseURL) {
    config.baseURL = resolveApiBaseUrl(useAppStore.getState().apiBaseUrlOverride)
  }

  return config
})
