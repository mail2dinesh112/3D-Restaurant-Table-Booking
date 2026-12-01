/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Welcome page rendering tests.
 */

import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { WelcomePage } from '@/pages/WelcomePage'
import * as connectionService from '@/services/connection.service'
import { connectedConnection, renderWithProviders } from '@/test/helpers'

vi.mock('@/services/connection.service')

// =========================================================
// TESTS
// =========================================================

describe('WelcomePage', () => {
  beforeEach(() => {
    vi.mocked(connectionService.checkApiConnection).mockResolvedValue(connectedConnection())
  })

  it('renders the product title and description', async () => {
    renderWithProviders(<WelcomePage />)

    expect(
      await screen.findByRole('heading', { level: 1, name: /explore the room/i }),
    ).toBeInTheDocument()

    expect(screen.getByText(/check live table availability/i)).toBeInTheDocument()
  })

  it('renders the phase roadmap and links to the restaurant environment', () => {
    renderWithProviders(<WelcomePage />)

    expect(screen.getByRole('heading', { name: /delivery roadmap/i })).toBeInTheDocument()

    const entryLink = screen.getByRole('link', { name: /find a table/i })

    expect(entryLink).toHaveAttribute('href', '/explore')
    expect(screen.getByRole('link', { name: /manage a booking/i })).toHaveAttribute(
      'href',
      '/cancel',
    )
  })
})
