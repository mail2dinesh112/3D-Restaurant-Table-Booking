/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Tests guest and cancellation input validation.
 */

import { describe, expect, it } from 'vitest'

import { cancellationFormSchema, customerDetailsSchema } from '@/schemas/booking.schema'

describe('booking input schemas', () => {
  it('normalizes valid Indian mobile numbers before sending them to the API', () => {
    expect(
      customerDetailsSchema.parse({
        customerName: '  Asha Rao  ',
        customerPhone: '098765 43210',
      }),
    ).toEqual({
      customerName: 'Asha Rao',
      customerPhone: '+919876543210',
    })
  })

  it('rejects invalid Indian mobile prefixes and malformed booking references', () => {
    expect(
      customerDetailsSchema.safeParse({
        customerName: 'Asha',
        customerPhone: '1234567890',
      }).success,
    ).toBe(false)

    expect(
      cancellationFormSchema.safeParse({
        bookingReference: 'UD-11111111',
        customerPhone: '+919876543210',
      }).success,
    ).toBe(false)
  })

  it('normalizes the booking reference to uppercase', () => {
    expect(
      cancellationFormSchema.parse({
        bookingReference: 'ud-23456789',
        customerPhone: '+919876543210',
      }).bookingReference,
    ).toBe('UD-23456789')
  })
})
