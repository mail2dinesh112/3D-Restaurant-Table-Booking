/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Tests server verification before showing booking success.
 */

import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BookingConfirmationPage } from '@/pages/BookingConfirmationPage'
import { getBooking } from '@/services/reservation-api'
import { renderWithProviders } from '@/test/helpers'

vi.mock('@/services/reservation-api', () => ({
  getBooking: vi.fn(),
}))

describe('BookingConfirmationPage', () => {
  beforeEach(() => {
    vi.mocked(getBooking).mockReset()
  })

  it('shows confirmation only after the backend returns the booking record', async () => {
    vi.mocked(getBooking).mockResolvedValue({
      booking_reference: 'UD-23456789',
      status: 'CONFIRMED',
      table_number: 'T04',
      guest_count: 4,
      reservation_date: '2026-12-03',
      start_time: '18:30',
      end_time: '20:00',
      customer_phone: '******3210',
    })

    renderWithProviders(
      <Routes>
        <Route path="/confirmation/:reference" element={<BookingConfirmationPage />} />
      </Routes>,
      { route: '/confirmation/UD-23456789' },
    )

    expect(await screen.findByRole('heading', { name: /your table is confirmed/i })).toBeVisible()
    expect(screen.getByText('UD-23456789')).toBeInTheDocument()
    expect(screen.getByText('T04')).toBeInTheDocument()
    expect(screen.getByText('******3210')).toBeInTheDocument()
    expect(getBooking).toHaveBeenCalledWith('UD-23456789')
  })

  it('does not show a success state when backend verification fails', async () => {
    vi.mocked(getBooking).mockRejectedValue(new Error('network unavailable'))

    renderWithProviders(
      <Routes>
        <Route path="/confirmation/:reference" element={<BookingConfirmationPage />} />
      </Routes>,
      { route: '/confirmation/UD-23456789' },
    )

    expect(
      await screen.findByRole('heading', { name: /we could not load your booking/i }),
    ).toBeVisible()
    expect(
      screen.queryByRole('heading', { name: /your table is confirmed/i }),
    ).not.toBeInTheDocument()
  })
})
