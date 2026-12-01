/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Tests configured local-time slot calculations.
 */

import { describe, expect, it } from 'vitest'

import { availabilityResponseSchema } from '@/schemas/reservation.schema'
import {
  getDefaultReservationPreferences,
  getReservationSlots,
  getRestaurantLocalDate,
} from '@/utils/reservation-time'

const availability = availabilityResponseSchema.parse({
  restaurant: {
    id: '39a54532-9494-4a56-a97a-4b6df5309d0c',
    name: 'Urban Dining',
    timezone: 'Asia/Kolkata',
    opening_time: '11:00',
    closing_time: '23:00',
    slot_minutes: 30,
    default_duration_minutes: 90,
  },
  reservation_date: '2026-12-03',
  start_time: '11:00',
  end_time: '12:30',
  guest_count: 1,
  scene_config: null,
  tables: [],
})

describe('reservation time helpers', () => {
  it('derives offered slots from restaurant hours, step and visit duration', () => {
    expect(getReservationSlots(availability, '2026-12-03')).toEqual(
      Array.from({ length: 22 }, (_, index) => {
        const totalMinutes = 11 * 60 + index * 30
        return `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`
      }),
    )
  })

  it('filters slots that have already started in the restaurant time zone', () => {
    const now = new Date('2026-12-03T07:15:00.000Z')

    expect(getRestaurantLocalDate(now, 'Asia/Kolkata')).toBe('2026-12-03')
    expect(getReservationSlots(availability, '2026-12-03', now).slice(0, 2)).toEqual([
      '13:00',
      '13:30',
    ])
  })

  it('defaults to the next restaurant-local day and the first configured slot', () => {
    const defaults = getDefaultReservationPreferences(
      availability,
      new Date('2026-12-03T18:00:00.000Z'),
    )

    expect(defaults).toEqual({
      reservationDate: '2026-12-04',
      startTime: '11:00',
      guestCount: 2,
    })
  })
})
