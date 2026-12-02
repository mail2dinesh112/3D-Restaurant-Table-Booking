/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Typed access to the existing root-mounted reservation API.
 */

import { z } from 'zod'

import { apiConfig, buildApiPath } from '@/config/env'
import { apiClient } from '@/services/api-client'
import {
  activeHoldSchema,
  availabilityResponseSchema,
  bookingConfirmationSchema,
  bookingLookupSchema,
  cancellationResponseSchema,
  holdResponseSchema,
  releasedHoldSchema,
} from '@/schemas/reservation.schema'
import type {
  ActiveHoldResponse,
  AvailabilityResponse,
  BookingConfirmation,
  BookingLookup,
  CancellationResponse,
  HoldResponse,
} from '@/schemas/reservation.schema'
import type { ApiEnvelope } from '@/types/api'

function parseEnvelope<TData extends z.ZodType>(payload: unknown, dataSchema: TData) {
  const envelope = z
    .object({
      message: z.string(),
      data: z.unknown(),
    })
    .parse(payload)

  return dataSchema.parse(envelope.data)
}

export interface AvailabilityRequest {
  reservation_date: string
  start_time: string
  guest_count: number
  client_session_id: string
}

export interface CreateHoldRequest extends AvailabilityRequest {
  table_id: string
}

export interface ConfirmBookingRequest {
  hold_id: string
  guest_count: number
  customer_name: string
  customer_phone: string
}

export interface CancelBookingRequest {
  booking_reference: string
  customer_phone: string
}

const BOOKING_CONFIRMATION_TIMEOUT_MS = 15_000

export async function getAvailability(request: AvailabilityRequest): Promise<AvailabilityResponse> {
  const response = await apiClient.get<ApiEnvelope<unknown>>(buildApiPath('/availability'), {
    params: request,
  })

  return parseEnvelope(response.data, availabilityResponseSchema)
}

export async function createHold(request: CreateHoldRequest): Promise<HoldResponse> {
  const response = await apiClient.post<ApiEnvelope<unknown>>(buildApiPath('/holds'), request)

  return parseEnvelope(response.data, holdResponseSchema)
}

export async function getHold(holdId: string, sessionToken: string): Promise<ActiveHoldResponse> {
  const response = await apiClient.get<ApiEnvelope<unknown>>(
    buildApiPath(`/holds/${encodeURIComponent(holdId)}`),
    { headers: { 'X-Hold-Session': sessionToken } },
  )

  return parseEnvelope(response.data, activeHoldSchema)
}

export async function releaseHold(
  holdId: string,
  sessionToken: string,
): Promise<{ hold_id: string; status: 'RELEASED' }> {
  const response = await apiClient.delete<ApiEnvelope<unknown>>(
    buildApiPath(`/holds/${encodeURIComponent(holdId)}`),
    { headers: { 'X-Hold-Session': sessionToken } },
  )

  return parseEnvelope(response.data, releasedHoldSchema)
}

export async function confirmBooking(
  request: ConfirmBookingRequest,
  sessionToken: string,
): Promise<BookingConfirmation> {
  const response = await apiClient.post<ApiEnvelope<unknown>>(buildApiPath('/bookings'), request, {
    headers: { 'X-Hold-Session': sessionToken },
    timeout: Math.max(apiConfig.timeoutMs, BOOKING_CONFIRMATION_TIMEOUT_MS),
  })

  return parseEnvelope(response.data, bookingConfirmationSchema)
}

export async function getBooking(reference: string): Promise<BookingLookup> {
  const response = await apiClient.get<ApiEnvelope<unknown>>(
    buildApiPath(`/bookings/${encodeURIComponent(reference)}`),
  )

  return parseEnvelope(response.data, bookingLookupSchema)
}

export async function cancelBooking(request: CancelBookingRequest): Promise<CancellationResponse> {
  const response = await apiClient.post<ApiEnvelope<unknown>>(
    buildApiPath('/bookings/cancel'),
    request,
  )

  return parseEnvelope(response.data, cancellationResponseSchema)
}
