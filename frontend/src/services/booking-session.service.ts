/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Session-only persistence for opaque booking credentials.
 */

import { z } from 'zod'

const storedHoldSchema = z.object({
  holdId: z.string().uuid(),
  sessionToken: z.string().min(20),
  clientSessionId: z.string().uuid(),
  tableId: z.string().uuid(),
  tableNumber: z.string().regex(/^T\d{2}$/),
})

export type StoredHold = z.infer<typeof storedHoldSchema>

const CLIENT_SESSION_KEY = 'restaurant-booking-client-session'
const ACTIVE_HOLD_KEY = 'restaurant-booking-active-hold'

export interface BookingSession {
  clientSessionId: string
  storedHold: StoredHold | null
  warning: string | null
}

export function loadBookingSession(): BookingSession {
  let clientSessionId = sessionStorage.getItem(CLIENT_SESSION_KEY)
  let warning: string | null = null
  if (!clientSessionId) {
    clientSessionId = crypto.randomUUID()
    sessionStorage.setItem(CLIENT_SESSION_KEY, clientSessionId)
  }

  const parsedSessionId = z.string().uuid().safeParse(clientSessionId)
  if (!parsedSessionId.success) {
    sessionStorage.removeItem(ACTIVE_HOLD_KEY)
    clientSessionId = crypto.randomUUID()
    sessionStorage.setItem(CLIENT_SESSION_KEY, clientSessionId)
    warning =
      'The previous browser session was invalid. Any earlier hold may remain unavailable until it expires.'
  }

  const validSessionId = z.string().uuid().parse(clientSessionId)
  const serializedHold = sessionStorage.getItem(ACTIVE_HOLD_KEY)
  if (!serializedHold) {
    return { clientSessionId: validSessionId, storedHold: null, warning }
  }

  try {
    const storedHold = storedHoldSchema.parse(JSON.parse(serializedHold))
    if (storedHold.clientSessionId === validSessionId) {
      return { clientSessionId: validSessionId, storedHold, warning }
    }

    sessionStorage.removeItem(ACTIVE_HOLD_KEY)
    return {
      clientSessionId: validSessionId,
      storedHold: null,
      warning: warning ?? 'A saved reservation could not be resumed in this browser session.',
    }
  } catch (error) {
    if (!(error instanceof SyntaxError) && !(error instanceof z.ZodError)) {
      throw error
    }

    sessionStorage.removeItem(ACTIVE_HOLD_KEY)
    return {
      clientSessionId: validSessionId,
      storedHold: null,
      warning:
        'Saved reservation details were invalid and have been cleared. Please choose a table again.',
    }
  }
}

export function persistActiveHold(hold: StoredHold): void {
  sessionStorage.setItem(ACTIVE_HOLD_KEY, JSON.stringify(storedHoldSchema.parse(hold)))
}

export function clearPersistedHold(): void {
  sessionStorage.removeItem(ACTIVE_HOLD_KEY)
}
