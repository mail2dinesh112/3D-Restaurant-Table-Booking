/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Tests live availability API parsing and request construction.
 */

import { AxiosHeaders } from 'axios'
import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { restaurantLayout } from '@/config/restaurant-layout'
import { apiClient } from '@/services/api-client'
import { getTableAvailability } from '@/services/table-availability.service'
import type { ApiEnvelope } from '@/types/api'

const request = {
  reservation_date: '2026-12-03',
  start_time: '11:00',
  guest_count: 2,
  client_session_id: 'a25eb533-7f2a-4f0e-8bc0-0d5f17b0b737',
}

const responseData = {
  restaurant: {
    id: '39a54532-9494-4a56-a97a-4b6df5309d0c',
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
  tables: [
    {
      id: 'fbca7904-81ae-4725-bda0-f30ebc5010c8',
      table_number: 'T01',
      capacity: 2,
      shape: 'round',
      position: [-3, 0, -2],
      rotation: 0,
      is_active: true,
      status: 'AVAILABLE',
    },
  ],
}

function axiosResponse<T>(data: T): AxiosResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { headers: new AxiosHeaders() },
  }
}

describe('live table availability service', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('calls the root availability endpoint and maps database table fields', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue(
      axiosResponse<ApiEnvelope<unknown>>({
        message: 'Availability loaded.',
        data: responseData,
      }),
    )

    const availability = await getTableAvailability(request)

    expect(getSpy).toHaveBeenCalledWith('/availability', { params: request })
    expect(availability.tables).toMatchObject([
      {
        id: responseData.tables[0]?.id,
        tableNumber: 'T01',
        isActive: true,
        status: 'AVAILABLE',
        position: [-3, 0, -2],
      },
    ])
    expect(availability.restaurant.timezone).toBe('Asia/Kolkata')
  })

  it('uses configured transforms for known tables while retaining live availability', async () => {
    const apiTable = responseData.tables.at(0)
    const layoutTable = restaurantLayout.tables.find((table) => table.tableNumber === 'T01')

    if (!apiTable || !layoutTable) {
      throw new Error('Expected T01 in the API fixture and restaurant layout.')
    }

    vi.spyOn(apiClient, 'get').mockResolvedValue(
      axiosResponse<ApiEnvelope<unknown>>({
        message: 'Availability loaded.',
        data: {
          ...responseData,
          tables: [
            {
              ...apiTable,
              id: layoutTable.id,
              table_number: layoutTable.tableNumber,
              capacity: layoutTable.capacity,
              shape: layoutTable.shape,
              position: [-3, 0, -2],
              rotation: 1.2,
              status: 'HELD',
            },
          ],
        },
      }),
    )

    const availability = await getTableAvailability(request)

    expect(availability.tables).toMatchObject([
      {
        id: layoutTable.id,
        position: layoutTable.position,
        rotation: layoutTable.rotation,
        status: 'HELD',
      },
    ])
  })

  it('rejects an invalid API status instead of defaulting to a mock value', async () => {
    const invalidResponse = {
      ...responseData,
      tables: [{ ...responseData.tables[0], status: 'UNKNOWN' }],
    }

    vi.spyOn(apiClient, 'get').mockResolvedValue(
      axiosResponse<ApiEnvelope<unknown>>({
        message: 'Availability loaded.',
        data: invalidResponse,
      }),
    )

    await expect(getTableAvailability(request)).rejects.toMatchObject({
      name: 'ZodError',
    })
  })
})
