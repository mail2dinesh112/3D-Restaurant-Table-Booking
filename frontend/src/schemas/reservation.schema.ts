/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Runtime validation for the live reservation API.
 */

import { z } from 'zod'

import { TABLE_AVAILABILITY_STATUSES } from '@/types/table'

const uuidSchema = z.string().uuid()
const localTimeSchema = z.string().regex(/^\d{2}:\d{2}$/)
const localDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const reservationTableSchema = z
  .object({
    id: uuidSchema,
    table_number: z.string().regex(/^T\d{2}$/),
    capacity: z.number().int().positive(),
    shape: z.enum(['round', 'square', 'rectangle']),
    position: z.tuple([z.number(), z.number(), z.number()]),
    rotation: z.number(),
    is_active: z.boolean(),
    status: z.enum(TABLE_AVAILABILITY_STATUSES),
    hold_id: uuidSchema.optional(),
  })
  .transform(({ table_number, is_active, ...table }) => ({
    ...table,
    tableNumber: table_number,
    isActive: is_active,
  }))

export const availabilityResponseSchema = z.object({
  restaurant: z.object({
    id: uuidSchema,
    name: z.string().min(1),
    timezone: z.string().min(1),
    opening_time: localTimeSchema,
    closing_time: localTimeSchema,
    slot_minutes: z.number().int().positive(),
    default_duration_minutes: z.number().int().positive(),
  }),
  reservation_date: localDateSchema,
  start_time: localTimeSchema,
  end_time: localTimeSchema,
  guest_count: z.number().int().positive(),
  scene_config: z.unknown().nullable(),
  tables: z.array(reservationTableSchema),
})

export const holdResponseSchema = z.object({
  hold_id: uuidSchema,
  session_token: z.string().min(20),
  status: z.literal('ACTIVE'),
  table_id: uuidSchema,
  guest_count: z.number().int().positive(),
  reservation_date: localDateSchema,
  start_time: localTimeSchema,
  end_time: localTimeSchema,
  expires_at: z.string().datetime({ offset: true }),
  expires_in_seconds: z.number().int().nonnegative(),
})

export const activeHoldSchema = z.object({
  hold_id: uuidSchema,
  status: z.literal('ACTIVE'),
  table_id: uuidSchema,
  guest_count: z.number().int().positive(),
  reservation_date: localDateSchema,
  start_time: localTimeSchema,
  end_time: localTimeSchema,
  expires_at: z.string().datetime({ offset: true }),
  expires_in_seconds: z.number().int().nonnegative(),
})

export const releasedHoldSchema = z.object({
  hold_id: uuidSchema,
  status: z.literal('RELEASED'),
})

export const bookingConfirmationSchema = z.object({
  id: uuidSchema,
  booking_reference: z.string().regex(/^UD-[23456789ACDEFGHJKLMNPQRSTUVWXYZ]{8}$/),
  status: z.literal('CONFIRMED'),
  table_id: uuidSchema,
  table_number: z.string().regex(/^T\d{2}$/),
  customer_name: z.string(),
  customer_phone: z.string().startsWith('+'),
  guest_count: z.number().int().positive(),
  reservation_date: localDateSchema,
  start_time: localTimeSchema,
  end_time: localTimeSchema,
})

export const bookingLookupSchema = z.object({
  booking_reference: z.string().regex(/^UD-[23456789ACDEFGHJKLMNPQRSTUVWXYZ]{8}$/),
  status: z.enum(['CONFIRMED', 'CANCELLED']),
  table_number: z
    .string()
    .regex(/^T\d{2}$/)
    .nullable(),
  guest_count: z.number().int().positive(),
  reservation_date: localDateSchema,
  start_time: localTimeSchema,
  end_time: localTimeSchema,
  customer_phone: z.string(),
})

export const cancellationResponseSchema = z.object({
  booking_reference: z.string().regex(/^UD-[23456789ACDEFGHJKLMNPQRSTUVWXYZ]{8}$/),
  status: z.literal('CANCELLED'),
  cancelled_at: z.string().datetime({ offset: true }),
})

export type AvailabilityResponse = z.infer<typeof availabilityResponseSchema>
export type ReservationTableResponse = z.infer<typeof reservationTableSchema>
export type HoldResponse = z.infer<typeof holdResponseSchema>
export type ActiveHoldResponse = z.infer<typeof activeHoldSchema>
export type BookingConfirmation = z.infer<typeof bookingConfirmationSchema>
export type BookingLookup = z.infer<typeof bookingLookupSchema>
export type CancellationResponse = z.infer<typeof cancellationResponseSchema>
