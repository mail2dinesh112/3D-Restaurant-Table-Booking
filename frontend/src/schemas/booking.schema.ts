/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Customer detail validation aligned with the reservation API.
 */

import { z } from 'zod'

function normalizePhoneNumber(value: string): string | null {
  let normalized = value.replace(/[\s().-]/g, '')

  if (normalized.startsWith('00')) {
    normalized = `+${normalized.slice(2)}`
  } else if (!normalized.startsWith('+')) {
    if (normalized.startsWith('0')) {
      normalized = normalized.slice(1)
    }

    if (normalized.length === 10) {
      normalized = `+91${normalized}`
    } else if (normalized.startsWith('91') && normalized.length === 12) {
      normalized = `+${normalized}`
    } else {
      return null
    }
  }

  if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
    return null
  }

  if (
    normalized.startsWith('+91') &&
    (normalized.length !== 13 || !'6789'.includes(normalized[3] ?? ''))
  ) {
    return null
  }

  return normalized
}

const customerPhoneSchema = z
  .string()
  .trim()
  .transform((value, context) => {
    const normalized = normalizePhoneNumber(value)
    if (!normalized) {
      context.addIssue({
        code: 'custom',
        message: 'Enter a valid mobile number, including the country code if needed.',
      })
      return z.NEVER
    }

    return normalized
  })

export const customerDetailsSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(120, 'Name must be 120 characters or fewer.')
    .refine((value) => !Array.from(value).some((character) => character.charCodeAt(0) < 32), {
      message: 'Name contains an invalid character.',
    }),
  customerPhone: customerPhoneSchema,
})

export type CustomerDetailsFormValues = z.input<typeof customerDetailsSchema>
export type CustomerDetails = z.output<typeof customerDetailsSchema>

export const cancellationFormSchema = z.object({
  bookingReference: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^UD-[23456789ACDEFGHJKLMNPQRSTUVWXYZ]{8}$/, 'Enter a valid booking reference.'),
  customerPhone: customerPhoneSchema,
})

export type CancellationFormValues = z.input<typeof cancellationFormSchema>
export type CancellationDetails = z.output<typeof cancellationFormSchema>
