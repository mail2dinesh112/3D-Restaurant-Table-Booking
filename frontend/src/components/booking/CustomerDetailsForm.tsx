/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Guest details form for confirming an active table hold.
 */

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import {
  customerDetailsSchema,
  type CustomerDetails,
  type CustomerDetailsFormValues,
} from '@/schemas/booking.schema'

interface CustomerDetailsFormProps {
  isSubmitting: boolean
  canSubmit: boolean
  errorMessage: string | null
  onSubmit: (details: CustomerDetails) => Promise<void>
}

export function CustomerDetailsForm({
  isSubmitting,
  canSubmit,
  errorMessage,
  onSubmit,
}: CustomerDetailsFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CustomerDetailsFormValues, undefined, CustomerDetails>({
    resolver: zodResolver(customerDetailsSchema),
    defaultValues: { customerName: '', customerPhone: '' },
    mode: 'onTouched',
  })

  return (
    <form className="flex flex-col gap-3" noValidate onSubmit={handleSubmit(onSubmit)}>
      <label className="flex flex-col gap-1.5 text-xs text-white/75">
        Your name
        <input
          autoComplete="name"
          maxLength={120}
          {...register('customerName')}
          className="rounded-lg border border-[#EDE7DC]/20 bg-[#242824] px-3 py-2.5 text-sm text-[#F5F0E7] placeholder:text-[#EDE7DC]/40"
          placeholder="Name for the reservation"
        />
        {errors.customerName ? (
          <span className="text-[11px] text-rose-200">{errors.customerName.message}</span>
        ) : null}
      </label>

      <label className="flex flex-col gap-1.5 text-xs text-white/75">
        Mobile number
        <input
          autoComplete="tel"
          inputMode="tel"
          {...register('customerPhone')}
          className="rounded-lg border border-[#EDE7DC]/20 bg-[#242824] px-3 py-2.5 text-sm text-[#F5F0E7] placeholder:text-[#EDE7DC]/40"
          placeholder="+91 98765 43210"
        />
        <span className="text-[10px] text-white/45">
          We use this number to find or cancel your reservation.
        </span>
        {errors.customerPhone ? (
          <span className="text-[11px] text-rose-200">{errors.customerPhone.message}</span>
        ) : null}
      </label>

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-lg border border-rose-300/20 bg-rose-400/10 p-3 text-xs leading-relaxed text-rose-100"
        >
          {errorMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting || !canSubmit}
        className="mt-1 rounded-xl bg-[#A68B59] px-4 py-3 text-sm font-semibold text-[#242824] transition hover:bg-[#B8A273] disabled:cursor-wait disabled:opacity-60"
      >
        {isSubmitting ? 'Confirming booking…' : 'Confirm booking'}
      </button>
    </form>
  )
}
