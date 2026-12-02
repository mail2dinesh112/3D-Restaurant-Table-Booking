/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Guest-facing reservation date, time and party-size controls.
 */

import type { ChangeEvent } from 'react'

import type { AvailabilityResponse } from '@/schemas/reservation.schema'
import type { ReservationPreferences as ReservationPreferencesValue } from '@/utils/reservation-time'
import { getReservationSlots, getRestaurantLocalDate } from '@/utils/reservation-time'

interface ReservationPreferencesProps {
  availability: AvailabilityResponse
  preferences: ReservationPreferencesValue
  onChange: (preferences: ReservationPreferencesValue) => void
  holdActive: boolean
  isRefreshing: boolean
}

export function ReservationPreferences({
  availability,
  preferences,
  onChange,
  holdActive,
  isRefreshing,
}: ReservationPreferencesProps) {
  const { restaurant } = availability
  const today = getRestaurantLocalDate(new Date(), restaurant.timezone)
  const slots = getReservationSlots(availability, preferences.reservationDate)
  const maxGuests = Math.min(6, Math.max(1, ...availability.tables.map((table) => table.capacity)))

  function updateDate(event: ChangeEvent<HTMLInputElement>) {
    const reservationDate = event.target.value
    const nextSlots = getReservationSlots(availability, reservationDate)
    onChange({
      ...preferences,
      reservationDate,
      startTime: nextSlots[0] ?? '',
    })
  }

  function updateTime(event: ChangeEvent<HTMLSelectElement>) {
    onChange({ ...preferences, startTime: event.target.value })
  }

  function updateGuestCount(event: ChangeEvent<HTMLSelectElement>) {
    onChange({ ...preferences, guestCount: Number(event.target.value) })
  }

  return (
    <section
      aria-label="Reservation preferences"
      className="pointer-events-auto w-full max-w-[760px] rounded-2xl border border-[#EDE7DC]/15 bg-[#242824]/90 p-3 shadow-xl backdrop-blur-xl"
    >
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[145px] flex-1 flex-col gap-1">
          <span className="text-[9px] uppercase tracking-[0.16em] text-[#EDE7DC]/60">Date</span>
          <input
            type="date"
            min={today}
            value={preferences.reservationDate}
            disabled={holdActive}
            onChange={updateDate}
            className="h-10 min-w-0 rounded-lg border border-[#EDE7DC]/20 bg-[#242824] px-2 text-xs text-[#F5F0E7] disabled:opacity-55"
          />
        </label>

        <label className="flex min-w-[115px] flex-1 flex-col gap-1">
          <span className="text-[9px] uppercase tracking-[0.16em] text-[#EDE7DC]/60">Time</span>
          <select
            value={preferences.startTime}
            disabled={holdActive || slots.length === 0}
            onChange={updateTime}
            className="h-10 rounded-lg border border-[#EDE7DC]/20 bg-[#242824] px-2 text-xs text-[#F5F0E7] disabled:opacity-55"
          >
            {slots.length === 0 ? <option value="">No times available</option> : null}
            {slots.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-[100px] flex-col gap-1">
          <span className="text-[9px] uppercase tracking-[0.16em] text-[#EDE7DC]/60">Guests</span>
          <select
            value={preferences.guestCount}
            disabled={holdActive}
            onChange={updateGuestCount}
            className="h-10 rounded-lg border border-[#EDE7DC]/20 bg-[#242824] px-2 text-xs text-[#F5F0E7] disabled:opacity-55"
          >
            {Array.from({ length: maxGuests }, (_, index) => index + 1).map((count) => (
              <option key={count} value={count}>
                {count} {count === 1 ? 'guest' : 'guests'}
              </option>
            ))}
          </select>
        </label>

        <div className="flex h-10 items-center gap-2 px-2 text-[10px] text-[#EDE7DC]/70">
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${isRefreshing ? 'animate-pulse bg-amber-300' : 'bg-emerald-300'}`}
          />
          {isRefreshing
            ? 'Updating tables…'
            : `${restaurant.default_duration_minutes} minute visit`}
        </div>
      </div>

      {holdActive ? (
        <p className="mt-2 text-[10px] leading-relaxed text-amber-100/80">
          Reservation preferences are locked while your table is held. Release the hold to change
          them.
        </p>
      ) : null}
    </section>
  )
}
