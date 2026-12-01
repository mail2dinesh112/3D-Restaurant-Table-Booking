/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Guest cancellation with an explicit server-validated final step.
 */

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

import { CancellationForm } from '@/components/booking/CancellationForm'
import { tableAvailabilityQueryKey } from '@/hooks/useTableAvailability'
import type { CancellationDetails } from '@/schemas/booking.schema'
import { cancelBooking } from '@/services/reservation-api'
import { getReservationErrorMessage } from '@/services/reservation-error'

export function CancelBookingPage() {
  const queryClient = useQueryClient()
  const [details, setDetails] = useState<CancellationDetails | null>(null)
  const [formDefaults, setFormDefaults] = useState<CancellationDetails | undefined>()
  const cancellationMutation = useMutation({
    mutationFn: (cancellation: CancellationDetails) =>
      cancelBooking({
        booking_reference: cancellation.bookingReference,
        customer_phone: cancellation.customerPhone,
      }),
    retry: 0,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: tableAvailabilityQueryKey })
    },
  })

  if (cancellationMutation.isSuccess) {
    return (
      <section className="mx-auto flex max-w-xl flex-col gap-6 rounded-3xl border border-emerald-300/20 bg-ink-900/70 p-6 shadow-2xl shadow-black/20 sm:p-9">
        <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-300">
          Cancellation complete
        </p>
        <h1 className="font-display text-3xl text-sand-50">Your reservation is cancelled</h1>
        <p className="text-sm leading-relaxed text-sand-200">
          The restaurant confirmed cancellation for booking{' '}
          <span className="font-mono text-sand-50">
            {cancellationMutation.data.booking_reference}
          </span>
          .
        </p>
        <Link
          to="/"
          className="w-fit rounded-xl bg-ember-500 px-5 py-3 text-sm font-semibold text-ink-950 transition hover:bg-ember-400"
        >
          Return to welcome
        </Link>
      </section>
    )
  }

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-6 rounded-3xl border border-ink-700 bg-ink-900/60 p-6 shadow-2xl shadow-black/20 sm:p-9">
      <div className="flex flex-col gap-2">
        <p className="text-[11px] uppercase tracking-[0.2em] text-ember-400">Manage reservation</p>
        <h1 className="font-display text-3xl text-sand-50">Cancel a booking</h1>
        <p className="text-sm leading-relaxed text-sand-400">
          Enter your booking reference and the mobile number used at checkout. We will verify both
          with the restaurant before making any change.
        </p>
      </div>

      {details ? (
        <div className="flex flex-col gap-5">
          <div className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4">
            <p className="text-sm font-semibold text-amber-100">Confirm cancellation</p>
            <p className="mt-2 text-sm leading-relaxed text-sand-200">
              Cancel booking{' '}
              <span className="font-mono text-sand-50">{details.bookingReference}</span>? This
              action is final. The server will validate the reference and mobile number before
              cancelling; no reservation details are displayed at this step.
            </p>
          </div>

          {cancellationMutation.isError ? (
            <p
              role="alert"
              className="rounded-xl border border-rose-300/20 bg-rose-400/10 p-4 text-sm leading-relaxed text-rose-100"
            >
              {getReservationErrorMessage(cancellationMutation.error, 'cancellation')}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={cancellationMutation.isPending}
              onClick={() => cancellationMutation.mutate(details)}
              className="rounded-xl bg-rose-400 px-5 py-3 text-sm font-semibold text-[#240d0c] transition hover:bg-rose-300 disabled:cursor-wait disabled:opacity-60"
            >
              {cancellationMutation.isPending
                ? 'Verifying and cancelling…'
                : 'Confirm cancellation'}
            </button>
            <button
              type="button"
              disabled={cancellationMutation.isPending}
              onClick={() => {
                cancellationMutation.reset()
                setFormDefaults(details)
                setDetails(null)
              }}
              className="rounded-xl border border-ink-600 px-5 py-3 text-sm font-medium text-sand-200 transition hover:bg-ink-800 disabled:opacity-50"
            >
              Edit details
            </button>
          </div>
        </div>
      ) : (
        <CancellationForm
          defaultValues={formDefaults}
          onContinue={(validatedDetails) => {
            setDetails(validatedDetails)
            setFormDefaults(validatedDetails)
          }}
        />
      )}

      <Link
        to="/"
        className="w-fit text-sm text-sand-400 underline underline-offset-4 hover:text-sand-100"
      >
        Return to welcome
      </Link>
    </section>
  )
}
