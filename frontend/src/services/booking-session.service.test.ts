/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Tests session-only hold credential persistence.
 */

import { beforeEach, describe, expect, it } from 'vitest'

import {
  clearPersistedHold,
  loadBookingSession,
  persistActiveHold,
} from '@/services/booking-session.service'

describe('booking session persistence', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('rehydrates only the opaque session and hold credentials from session storage', () => {
    const firstSession = loadBookingSession()
    const hold = {
      holdId: 'fbca7904-81ae-4725-bda0-f30ebc5010c8',
      sessionToken: 'server-issued-one-time-token-with-sufficient-length',
      clientSessionId: firstSession.clientSessionId,
      tableId: 'd0d6511c-5f8e-4e29-b66d-f42d16f083fd',
      tableNumber: 'T04',
    }

    persistActiveHold(hold)

    expect(loadBookingSession()).toEqual({
      clientSessionId: firstSession.clientSessionId,
      storedHold: hold,
      warning: null,
    })
    expect(sessionStorage.getItem('restaurant-booking-active-hold')).not.toContain('customerPhone')
    expect(sessionStorage.getItem('restaurant-booking-active-hold')).not.toContain('customerName')

    clearPersistedHold()
    expect(loadBookingSession().storedHold).toBeNull()
  })
})
