/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Displays only a server-verified booking confirmation.
 */

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useParams } from 'react-router-dom'
import { z } from 'zod'

import { getBooking } from '@/services/reservation-api'

const confirmationStateSchema = z.object({
  customerName: z.string().trim().min(1).max(120),
  holdCleanupWarning: z.string().max(200).optional(),
})

export function BookingConfirmationPage() {
  const { reference = '' } = useParams()
  const location = useLocation()
  const state = useMemo(
    () => confirmationStateSchema.safeParse(location.state).data ?? null,
    [location.state],
  )
  const bookingQuery = useQuery({
    queryKey: ['booking-confirmation', reference],
    queryFn: () => getBooking(reference),
    enabled: reference.length > 0,
    retry: 0,
    staleTime: 0,
  })

  if (bookingQuery.isPending) {
    return (
      <section className="mx-auto max-w-xl rounded-3xl border border-ink-700 bg-ink-900/60 p-8 text-center">
        <p role="status" className="text-sm text-sand-300">
          Verifying booking {reference} with the restaurant…
        </p>
      </section>
    )
  }

  if (bookingQuery.isError || !bookingQuery.data) {
    return (
      <section className="mx-auto flex max-w-xl flex-col gap-5 rounded-3xl border border-amber-300/20 bg-ink-900/60 p-8">
        <p className="text-[11px] uppercase tracking-[0.2em] text-amber-300">Verification needed</p>
        <h1 className="font-display text-3xl text-sand-50">We could not load your booking</h1>
        <p className="text-sm leading-relaxed text-sand-300">
          The restaurant did not return a verified booking record. Check your connection and retry
          before assuming the reservation is confirmed.
        </p>
        <p className="font-mono text-sm text-sand-100">Reference: {reference || 'not provided'}</p>
        <button
          type="button"
          onClick={() => void bookingQuery.refetch()}
          className="w-fit rounded-xl border border-ink-600 px-4 py-2 text-sm text-sand-100 transition hover:bg-ink-800"
        >
          Retry verification
        </button>
      </section>
    )
  }

  const booking = bookingQuery.data
  const isConfirmed = booking.status === 'CONFIRMED'

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-6 rounded-3xl border border-emerald-300/20 bg-ink-900/70 p-6 shadow-2xl shadow-black/20 sm:p-9">
      <div className="grid size-12 place-items-center rounded-full border border-emerald-300/30 bg-emerald-400/10 text-xl text-emerald-200">
        {isConfirmed ? '✓' : '×'}
      </div>
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-300">
          {isConfirmed ? 'Server verified' : 'Reservation cancelled'}
        </p>
        <h1 className="mt-2 font-display text-3xl text-sand-50">
          {isConfirmed ? 'Your table is confirmed' : 'This reservation is cancelled'}
        </h1>
        {state?.customerName ? (
          <p className="mt-2 text-sm text-sand-300">Thank you, {state.customerName}.</p>
        ) : null}
      </div>

      {state?.holdCleanupWarning ? (
        <p
          role="status"
          className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm leading-relaxed text-amber-100"
        >
          {state.holdCleanupWarning}
        </p>
      ) : null}

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 rounded-2xl border border-ink-700 bg-ink-950/50 p-5 text-sm">
        <dt className="text-sand-400">Booking reference</dt>
        <dd className="text-right font-mono text-sand-50">{booking.booking_reference}</dd>
        <dt className="text-sand-400">Table</dt>
        <dd className="text-right text-sand-50">{booking.table_number ?? 'Restaurant table'}</dd>
        <dt className="text-sand-400">Guests</dt>
        <dd className="text-right text-sand-50">{booking.guest_count}</dd>
        <dt className="text-sand-400">Date</dt>
        <dd className="text-right text-sand-50">{booking.reservation_date}</dd>
        <dt className="text-sand-400">Time</dt>
        <dd className="text-right text-sand-50">
          {booking.start_time}–{booking.end_time} (restaurant local time)
        </dd>
        <dt className="text-sand-400">Mobile</dt>
        <dd className="text-right text-sand-50">{booking.customer_phone}</dd>
      </dl>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/explore"
          className="rounded-xl bg-ember-500 px-5 py-3 text-sm font-semibold text-ink-950 transition hover:bg-ember-400"
        >
          Explore the restaurant
        </Link>
        {isConfirmed ? (
          <Link
            to="/cancel"
            className="rounded-xl border border-ink-600 px-5 py-3 text-sm font-medium text-sand-200 transition hover:bg-ink-800"
          >
            Cancel booking
          </Link>
        ) : null}
      </div>
    </section>
  )
}
