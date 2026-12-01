/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Validates the guest-provided reference and mobile number.
 */

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import {
  cancellationFormSchema,
  type CancellationDetails,
  type CancellationFormValues,
} from '@/schemas/booking.schema'

interface CancellationFormProps {
  defaultValues?: CancellationFormValues
  onContinue: (details: CancellationDetails) => void
}

export function CancellationForm({ defaultValues, onContinue }: CancellationFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CancellationFormValues, undefined, CancellationDetails>({
    resolver: zodResolver(cancellationFormSchema),
    defaultValues: defaultValues ?? { bookingReference: '', customerPhone: '' },
    mode: 'onTouched',
  })

  return (
    <form className="flex flex-col gap-5" noValidate onSubmit={handleSubmit(onContinue)}>
      <label className="flex flex-col gap-2 text-sm text-sand-200">
        Booking reference
        <input
          autoComplete="off"
          maxLength={11}
          {...register('bookingReference')}
          className="rounded-xl border border-ink-600 bg-ink-950 px-4 py-3 font-mono text-sm uppercase tracking-wider text-sand-50 placeholder:normal-case placeholder:tracking-normal placeholder:text-sand-400/60"
          placeholder="UD-23456789"
        />
        {errors.bookingReference ? (
          <span className="text-xs text-rose-300">{errors.bookingReference.message}</span>
        ) : null}
      </label>

      <label className="flex flex-col gap-2 text-sm text-sand-200">
        Mobile number used for booking
        <input
          autoComplete="tel"
          inputMode="tel"
          {...register('customerPhone')}
          className="rounded-xl border border-ink-600 bg-ink-950 px-4 py-3 text-sm text-sand-50 placeholder:text-sand-400/60"
          placeholder="+91 98765 43210"
        />
        {errors.customerPhone ? (
          <span className="text-xs text-rose-300">{errors.customerPhone.message}</span>
        ) : null}
      </label>

      <button
        type="submit"
        className="rounded-xl bg-ember-500 px-5 py-3 text-sm font-semibold text-ink-950 transition hover:bg-ember-400"
      >
        Review cancellation
      </button>
    </form>
  )
}
