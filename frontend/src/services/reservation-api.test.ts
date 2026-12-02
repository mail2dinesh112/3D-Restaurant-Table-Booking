/**
 * Author                : DINESHKUMAR A
 * Created Date          : 02nd DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Tests the booking-confirmation request timeout.
 */

import type { AxiosAdapter } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'

import { apiClient } from '@/services/api-client'
import { confirmBooking } from '@/services/reservation-api'

describe('reservation API booking confirmation', () => {
  const defaultAdapter = apiClient.defaults.adapter
  const defaultTimeout = apiClient.defaults.timeout

  afterEach(() => {
    apiClient.defaults.adapter = defaultAdapter
    apiClient.defaults.timeout = defaultTimeout
  })

  it('uses a longer timeout than the general API client for booking writes', async () => {
    apiClient.defaults.timeout = 1_000
    let requestTimeout: number | undefined
    const adapter: AxiosAdapter = async (config) => {
      requestTimeout = config.timeout

      return {
        data: {
          message: 'Booking confirmed.',
          data: {
            id: '7db09ba8-48ad-4b35-9b71-000000000001',
            booking_reference: 'UD-JLAGSL3S',
            status: 'CONFIRMED',
            table_id: '7db09ba8-48ad-4b35-9b71-000000000008',
            table_number: 'T08',
            customer_name: 'Test Customer',
            customer_phone: '+919876543210',
            guest_count: 2,
            reservation_date: '2026-12-03',
            start_time: '11:00',
            end_time: '12:30',
          },
        },
        status: 201,
        statusText: 'Created',
        headers: {},
        config,
      }
    }
    apiClient.defaults.adapter = adapter

    const booking = await confirmBooking(
      {
        hold_id: '7db09ba8-48ad-4b35-9b71-000000000008',
        guest_count: 2,
        customer_name: 'Test Customer',
        customer_phone: '+919876543210',
      },
      'test-session-token-with-sufficient-length',
    )

    expect(requestTimeout).toBeGreaterThanOrEqual(15_000)
    expect(booking.booking_reference).toBe('UD-JLAGSL3S')
  })
})
