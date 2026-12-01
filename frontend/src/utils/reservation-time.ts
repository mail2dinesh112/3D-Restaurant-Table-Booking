/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Restaurant-local dates and valid reservation slots.
 */

import type { AvailabilityResponse } from '@/schemas/reservation.schema'

export interface ReservationPreferences {
  reservationDate: string
  startTime: string
  guestCount: number
}

function getDateParts(date: Date, timeZone: string): Record<string, string> {
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  )
}

export function getRestaurantLocalDate(date: Date, timeZone: string): string {
  const parts = getDateParts(date, timeZone)
  const year = parts.year
  const month = parts.month
  const day = parts.day
  if (!year || !month || !day) {
    throw new Error('The restaurant time zone could not be used to calculate the local date.')
  }

  return `${year}-${month}-${day}`
}

export function addCalendarDays(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('A valid calendar date is required.')
  }

  parsed.setUTCDate(parsed.getUTCDate() + days)
  return parsed.toISOString().slice(0, 10)
}

function getLocalMinutes(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const hour = Number(parts.find((part) => part.type === 'hour')?.value)
  const minute = Number(parts.find((part) => part.type === 'minute')?.value)

  if (!Number.isInteger(hour) || !Number.isInteger(minute)) {
    throw new Error('The restaurant time zone could not be used to calculate the local time.')
  }

  return hour * 60 + minute
}

function toMinutes(time: string): number {
  const parts = time.split(':')
  const hours = Number(parts[0] ?? Number.NaN)
  const minutes = Number(parts[1] ?? Number.NaN)
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) {
    throw new Error('The restaurant returned an invalid reservation time.')
  }

  return hours * 60 + minutes
}

function toTimeString(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(remainingMinutes).padStart(2, '0')}`
}

export function getReservationSlots(
  availability: AvailabilityResponse,
  reservationDate: string,
  now = new Date(),
): string[] {
  const { restaurant } = availability
  const opening = toMinutes(restaurant.opening_time)
  const closing = toMinutes(restaurant.closing_time)
  const today = getRestaurantLocalDate(now, restaurant.timezone)
  const earliest = reservationDate === today ? getLocalMinutes(now, restaurant.timezone) : opening
  const slots: string[] = []

  for (
    let start = opening;
    start + restaurant.default_duration_minutes <= closing;
    start += restaurant.slot_minutes
  ) {
    if (start >= earliest) {
      slots.push(toTimeString(start))
    }
  }

  return slots
}

export function getDefaultReservationPreferences(
  availability: AvailabilityResponse,
  now = new Date(),
): ReservationPreferences {
  const reservationDate = addCalendarDays(
    getRestaurantLocalDate(now, availability.restaurant.timezone),
    1,
  )
  const slots = getReservationSlots(availability, reservationDate, now)
  const startTime = slots[0]

  if (!startTime) {
    throw new Error('The restaurant has no available reservation slots for the next day.')
  }

  return { reservationDate, startTime, guestCount: 2 }
}

export function getAvailabilityBootstrapDate(now = new Date()): string {
  return addCalendarDays(now.toISOString().slice(0, 10), 2)
}
