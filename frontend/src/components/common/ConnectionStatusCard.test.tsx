/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Backend connection status handling tests.
 */

import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ConnectionStatusCard } from '@/components/common/ConnectionStatusCard'
import { useAppStore } from '@/store/app.store'
import * as connectionService from '@/services/connection.service'
import {
  connectedConnection,
  renderWithProviders,
  unavailableConnection,
} from '@/test/helpers'

vi.mock('@/services/connection.service')

const mockedCheck = vi.mocked(connectionService.checkApiConnection)

// =========================================================
// TESTS
// =========================================================

describe('ConnectionStatusCard', () => {
  beforeEach(() => {
    useAppStore.setState({ apiBaseUrlOverride: null })
  })

  it('shows the loading state while the probe is in flight', () => {
    mockedCheck.mockReturnValue(new Promise(() => undefined))

    renderWithProviders(<ConnectionStatusCard />)

    expect(screen.getByText('Checking backend')).toBeInTheDocument()
  })

  it('shows a connected state with probe details', async () => {
    mockedCheck.mockResolvedValue(connectedConnection())

    renderWithProviders(<ConnectionStatusCard />)

    expect(await screen.findByText('Backend connected')).toBeInTheDocument()
    expect(screen.getByText('http://localhost:8000')).toBeInTheDocument()
    expect(screen.getByText('/api/openapi.json')).toBeInTheDocument()
    expect(screen.getByText('200')).toBeInTheDocument()
  })

  it('shows an unavailable state with the failure reason', async () => {
    mockedCheck.mockResolvedValue(unavailableConnection())

    renderWithProviders(<ConnectionStatusCard />)

    expect(await screen.findByText('Backend unavailable')).toBeInTheDocument()
    expect(
      screen.getByText(/unable to reach the backend\. confirm the api server is running\./i),
    ).toBeInTheDocument()
  })
})
