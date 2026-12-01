import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useTableAvailability } from '@/hooks/useTableAvailability'
import type { AvailabilityResponse } from '@/schemas/reservation.schema'
import { getTableAvailability } from '@/services/table-availability.service'
import type { AvailabilityRequest } from '@/services/reservation-api'

vi.mock('@/services/table-availability.service', () => ({
  getTableAvailability: vi.fn(),
}))

const request: AvailabilityRequest = {
  reservation_date: '2030-01-15',
  start_time: '11:00',
  guest_count: 2,
  client_session_id: 'a6a4ef34-c67f-4f20-bd8a-fc9e64c8f89d',
}

const availability: AvailabilityResponse = {
  restaurant: {
    id: '39dc9878-30a7-45f4-96f2-e5f2d3ab64cc',
    name: 'Urban Dining',
    timezone: 'Asia/Kolkata',
    opening_time: '11:00',
    closing_time: '23:00',
    slot_minutes: 30,
    default_duration_minutes: 90,
  },
  reservation_date: request.reservation_date,
  start_time: request.start_time,
  end_time: '12:30',
  guest_count: request.guest_count,
  scene_config: null,
  tables: [],
}

describe('useTableAvailability', () => {
  beforeEach(() => {
    vi.mocked(getTableAvailability).mockReset()
    vi.mocked(getTableAvailability).mockResolvedValue(availability)
  })

  it('does not keep previous tables visible when reservation preferences have no valid slot', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const initialProps: { availabilityRequest: AvailabilityRequest | null } = {
      availabilityRequest: request,
    }
    const { result, rerender } = renderHook(
      ({ availabilityRequest }) => useTableAvailability(availabilityRequest),
      { initialProps, wrapper },
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    rerender({ availabilityRequest: null })

    expect(result.current.data).toBeUndefined()
    expect(getTableAvailability).toHaveBeenCalledTimes(1)
  })
})
