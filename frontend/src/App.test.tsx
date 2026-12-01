/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Application rendering test.
 */

import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import App from '@/App'
import * as connectionService from '@/services/connection.service'
import { connectedConnection } from '@/test/helpers'

vi.mock('@/services/connection.service')

// =========================================================
// TESTS
// =========================================================

describe('App', () => {
  it('renders the application shell and the welcome route', async () => {
    vi.mocked(connectionService.checkApiConnection).mockResolvedValue(connectedConnection())

    render(<App />)

    expect(
      await screen.findByRole('heading', { level: 1, name: /explore the room/i }),
    ).toBeInTheDocument()

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })
})
