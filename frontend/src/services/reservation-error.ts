/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Guest-safe messages for reservation API failures.
 */

import { ApiError } from '@/services/api-error'

export type ReservationOperation = 'availability' | 'hold' | 'booking' | 'cancellation'

export function getReservationErrorMessage(
  error: unknown,
  operation: ReservationOperation,
): string {
  if (!(error instanceof ApiError)) {
    return 'Something went wrong. Please try again.'
  }

  if (error.status === 429) {
    return 'There have been too many attempts. Please wait a moment and try again.'
  }

  if (error.code === 'TABLE_UNAVAILABLE') {
    return 'This table is no longer available for that time. Choose another table or time.'
  }

  if (error.code === 'HOLD_EXPIRED') {
    return 'Your five-minute table hold has expired. Select an available table to start again.'
  }

  if (error.code === 'HOLD_INVALID' || error.code === 'HOLD_FORBIDDEN') {
    return 'This table hold can no longer be used. Choose an available table to start again.'
  }

  if (operation === 'cancellation' && error.code === 'ALREADY_CANCELLED') {
    return 'This reservation has already been cancelled.'
  }

  if (operation === 'cancellation' && error.code === 'BOOKING_IN_PAST') {
    return 'This reservation can no longer be cancelled because it has already started.'
  }

  if (operation === 'cancellation' && error.code === 'NOT_FOUND') {
    return 'We could not find a reservation matching those details. Check the reference and mobile number.'
  }

  if (operation === 'booking' && ['NETWORK_ERROR', 'TIMEOUT'].includes(error.code ?? '')) {
    return 'We could not verify the confirmation response. Do not submit again; contact the restaurant with your reservation details.'
  }

  if (operation === 'cancellation' && ['NETWORK_ERROR', 'TIMEOUT'].includes(error.code ?? '')) {
    return 'We could not verify the cancellation response. Contact the restaurant before trying again.'
  }

  if (operation === 'availability') {
    return 'Live availability could not be loaded. Check your connection and retry.'
  }

  if (operation === 'hold') {
    return 'This table could not be held. Refresh availability and choose another table.'
  }

  if (operation === 'cancellation') {
    return 'The cancellation could not be completed. Check your details and try again.'
  }

  return 'The reservation could not be confirmed. Please try again.'
}
