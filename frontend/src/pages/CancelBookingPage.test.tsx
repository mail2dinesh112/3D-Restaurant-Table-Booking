/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Tests the explicit confirmation step before cancellation.
 */

import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CancelBookingPage } from '@/pages/CancelBookingPage'
import { cancelBooking } from '@/services/reservation-api'
import { renderWithProviders } from '@/test/helpers'

vi.mock('@/services/reservation-api', () => ({
  cancelBooking: vi.fn(),
}))

describe('CancelBookingPage', () => {
  beforeEach(() => {
    vi.mocked(cancelBooking).mockReset()
  })

  it('only cancels after explicit confirmation and reports the server result', async () => {
    vi.mocked(cancelBooking).mockResolvedValue({
      booking_reference: 'UD-23456789',
      status: 'CANCELLED',
      cancelled_at: '2026-12-01T10:00:00+00:00',
    })
    const user = userEvent.setup()
    renderWithProviders(<CancelBookingPage />, { route: '/cancel' })

    await user.type(screen.getByLabelText(/booking reference/i), 'ud-23456789')
    await user.type(screen.getByLabelText(/mobile number used for booking/i), '98765 43210')
    await user.click(screen.getByRole('button', { name: /review cancellation/i }))

    const confirmButton = await screen.findByRole('button', { name: /confirm cancellation/i })
    expect(cancelBooking).not.toHaveBeenCalled()

    await user.click(confirmButton)

    await waitFor(() => {
      expect(cancelBooking).toHaveBeenCalledWith({
        booking_reference: 'UD-23456789',
        customer_phone: '+919876543210',
      })
    })
    expect(
      await screen.findByRole('heading', { name: /your reservation is cancelled/i }),
    ).toBeVisible()
  })

  it('does not present booking details before backend verification', async () => {
    const user = userEvent.setup()
    renderWithProviders(<CancelBookingPage />, { route: '/cancel' })

    await user.type(screen.getByLabelText(/booking reference/i), 'UD-23456789')
    await user.type(screen.getByLabelText(/mobile number used for booking/i), '+919876543210')
    await user.click(screen.getByRole('button', { name: /review cancellation/i }))

    expect(await screen.findByText(/the server will validate the reference/i)).toBeInTheDocument()
    expect(screen.queryByText(/table t\d/i)).not.toBeInTheDocument()
    expect(cancelBooking).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: /edit details/i }))
    expect(screen.getByLabelText(/booking reference/i)).toHaveValue('UD-23456789')
    expect(screen.getByLabelText(/mobile number used for booking/i)).toHaveValue('+919876543210')
  })
})
