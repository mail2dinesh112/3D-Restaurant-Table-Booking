/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Render helpers and fixtures for component tests.
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, type RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'

import type { ApiConnectionResult } from '@/types/api'

// =========================================================
// QUERY CLIENT
// =========================================================

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchInterval: false,
        refetchOnWindowFocus: false,
        gcTime: 0,
        staleTime: 0,
      },
    },
  })
}

// =========================================================
// RENDER
// =========================================================

interface RenderWithProvidersOptions {
  route?: string
}

export function renderWithProviders(
  ui: ReactElement,
  options: RenderWithProvidersOptions = {},
): RenderResult {
  const queryClient = createTestQueryClient()

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[options.route ?? '/']}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

// =========================================================
// FIXTURES
// =========================================================

export function connectedConnection(
  overrides: Partial<ApiConnectionResult> = {},
): ApiConnectionResult {
  return {
    status: 'connected',
    baseUrl: 'http://localhost:8000',
    probePath: '/api/openapi.json',
    httpStatus: 200,
    latencyMs: 12,
    checkedAt: '2026-12-01T10:00:00.000Z',
    message: null,
    ...overrides,
  }
}

export function unavailableConnection(
  overrides: Partial<ApiConnectionResult> = {},
): ApiConnectionResult {
  return {
    status: 'unavailable',
    baseUrl: 'http://localhost:8000',
    probePath: '/api/openapi.json',
    httpStatus: null,
    latencyMs: 5,
    checkedAt: '2026-12-01T10:00:00.000Z',
    message: 'Unable to reach the backend. Confirm the API server is running.',
    ...overrides,
  }
}
