/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Tests configured API origin handling for booking requests.
 */

import type { AxiosAdapter } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'

import { apiClient } from '@/services/api-client'
import { useAppStore } from '@/store/app.store'

describe('API client origin selection', () => {
  const defaultAdapter = apiClient.defaults.adapter

  afterEach(() => {
    apiClient.defaults.adapter = defaultAdapter
    useAppStore.getState().resetApiBaseUrlOverride()
  })

  it('uses the saved developer backend override for feature requests', async () => {
    useAppStore.getState().setApiBaseUrlOverride('https://restaurant-api.example')
    let resolvedBaseUrl: string | undefined
    const adapter: AxiosAdapter = async (config) => {
      resolvedBaseUrl = config.baseURL
      return {
        data: {},
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }
    apiClient.defaults.adapter = adapter

    await apiClient.get('/availability')

    expect(resolvedBaseUrl).toBe('https://restaurant-api.example')
  })

  it('preserves an explicit origin used by the connection probe', async () => {
    useAppStore.getState().setApiBaseUrlOverride('https://booking-api.example')
    let resolvedBaseUrl: string | undefined
    const adapter: AxiosAdapter = async (config) => {
      resolvedBaseUrl = config.baseURL
      return {
        data: {},
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }
    apiClient.defaults.adapter = adapter

    await apiClient.get('/api/openapi.json', { baseURL: 'https://probe-api.example' })

    expect(resolvedBaseUrl).toBe('https://probe-api.example')
  })
})
