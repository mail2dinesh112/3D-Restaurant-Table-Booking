/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Owns the server-validated lifecycle of a guest table hold.
 */

import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { tableAvailabilityQueryKey } from '@/hooks/useTableAvailability'
import { clearPersistedHold, persistActiveHold } from '@/services/booking-session.service'
import type { StoredHold } from '@/services/booking-session.service'
import { createHold, getHold, releaseHold } from '@/services/reservation-api'
import type { ActiveHoldResponse } from '@/schemas/reservation.schema'
import type { RestaurantTableWithAvailability } from '@/types/table'
import type { ReservationPreferences } from '@/utils/reservation-time'
import { ApiError } from '@/services/api-error'

interface CreateHoldInput {
  table: RestaurantTableWithAvailability
  preferences: ReservationPreferences
  clientSessionId: string
}

interface ActiveBookingHold {
  persisted: StoredHold
  server: ActiveHoldResponse
}

const HOLD_INVALID_CODES = new Set(['NOT_FOUND', 'HOLD_EXPIRED', 'HOLD_INVALID', 'HOLD_FORBIDDEN'])

function isUnavailableHoldError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 404 ||
      error.status === 409 ||
      error.status === 410 ||
      error.status === 403 ||
      (error.code !== null && HOLD_INVALID_CODES.has(error.code)))
  )
}

function clearHoldStorage(): boolean {
  try {
    clearPersistedHold()
    return true
  } catch (error) {
    if (!(error instanceof DOMException)) {
      throw error
    }

    return false
  }
}

export function useBookingHold(initialHold: StoredHold | null) {
  const queryClient = useQueryClient()
  const [storedHold, setStoredHold] = useState<StoredHold | null>(initialHold)
  const [holdMessage, setHoldMessage] = useState<string | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null)
  const expiredHoldIdRef = useRef<string | null>(null)

  useEffect(() => {
    setStoredHold(initialHold)
  }, [initialHold])

  const holdQuery = useQuery({
    queryKey: ['reservation-hold', storedHold?.holdId ?? null],
    queryFn: () => {
      if (!storedHold) {
        throw new Error('A hold credential is required to validate a reservation hold.')
      }

      return getHold(storedHold.holdId, storedHold.sessionToken)
    },
    enabled: storedHold !== null,
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: false,
  })

  const createHoldMutation = useMutation({
    mutationFn: async ({ table, preferences, clientSessionId: sessionId }: CreateHoldInput) => {
      const created = await createHold({
        table_id: table.id,
        client_session_id: sessionId,
        reservation_date: preferences.reservationDate,
        start_time: preferences.startTime,
        guest_count: preferences.guestCount,
      })

      return {
        created,
        table,
        sessionId,
      }
    },
    onSuccess: ({ created, table, sessionId }) => {
      const nextHold: StoredHold = {
        holdId: created.hold_id,
        sessionToken: created.session_token,
        clientSessionId: sessionId,
        tableId: table.id,
        tableNumber: table.tableNumber,
      }

      setStoredHold(nextHold)
      setHoldMessage(null)
      expiredHoldIdRef.current = null
      try {
        persistActiveHold(nextHold)
      } catch (error) {
        if (!(error instanceof DOMException)) {
          throw error
        }

        setHoldMessage(
          'Your table is held, but this browser could not save the secure hold details. Keep this page open to continue.',
        )
      }
      void queryClient.invalidateQueries({ queryKey: tableAvailabilityQueryKey })
    },
    onError: () => {
      setHoldMessage('This table could not be held. Refresh availability and choose another table.')
    },
  })

  const releaseHoldMutation = useMutation({
    mutationFn: async () => {
      if (!storedHold) {
        throw new Error('There is no active reservation hold to release.')
      }

      return releaseHold(storedHold.holdId, storedHold.sessionToken)
    },
    onSuccess: () => {
      const cleared = clearHoldStorage()
      setStoredHold(null)
      setRemainingSeconds(null)
      setHoldMessage(
        cleared
          ? null
          : 'The hold was released, but this browser could not clear its saved details. Close this tab to remove them.',
      )
      void queryClient.invalidateQueries({ queryKey: tableAvailabilityQueryKey })
    },
    onError: (error) => {
      if (isUnavailableHoldError(error)) {
        const cleared = clearHoldStorage()
        setStoredHold(null)
        setRemainingSeconds(null)
        setHoldMessage(
          cleared
            ? 'Your hold is no longer active. Choose an available table to start again.'
            : 'Your hold is no longer active, but this browser could not clear its saved details. Close this tab to remove them.',
        )
        void queryClient.invalidateQueries({ queryKey: tableAvailabilityQueryKey })
        return
      }

      setHoldMessage(
        'We could not release your hold. Please retry when your connection is restored.',
      )
    },
  })

  useEffect(() => {
    if (!storedHold || !holdQuery.isError || !isUnavailableHoldError(holdQuery.error)) {
      return
    }

    const cleared = clearHoldStorage()
    setStoredHold(null)
    setRemainingSeconds(null)
    setHoldMessage(
      cleared
        ? 'Your previous hold has expired or is no longer active. Choose a table to continue.'
        : 'Your previous hold is no longer active, but this browser could not clear its saved details. Close this tab to remove them.',
    )
    expiredHoldIdRef.current = storedHold.holdId
    void queryClient.invalidateQueries({ queryKey: tableAvailabilityQueryKey })
  }, [holdQuery.error, holdQuery.isError, queryClient, storedHold])

  useEffect(() => {
    if (!holdQuery.data || !storedHold) {
      setRemainingSeconds(null)
      return
    }

    const expiresAt = Date.now() + holdQuery.data.expires_in_seconds * 1000
    const updateRemaining = () => {
      setRemainingSeconds(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)))
    }

    updateRemaining()
    const intervalId = window.setInterval(updateRemaining, 1000)
    return () => window.clearInterval(intervalId)
  }, [holdQuery.dataUpdatedAt, holdQuery.data, storedHold])

  useEffect(() => {
    if (!storedHold || remainingSeconds !== 0 || expiredHoldIdRef.current === storedHold.holdId) {
      return
    }

    expiredHoldIdRef.current = storedHold.holdId
    void holdQuery.refetch()
  }, [holdQuery, remainingSeconds, storedHold])

  const activeHold: ActiveBookingHold | null =
    storedHold && holdQuery.data && holdQuery.isSuccess
      ? { persisted: storedHold, server: holdQuery.data }
      : null

  function clearAfterConfirmation(): boolean {
    const cleared = clearHoldStorage()
    if (!cleared) {
      setHoldMessage(
        'Your booking is confirmed, but this browser could not clear the saved hold details. Close this tab to remove them.',
      )
    }
    setStoredHold(null)
    setRemainingSeconds(null)
    void queryClient.invalidateQueries({ queryKey: tableAvailabilityQueryKey })
    return cleared
  }

  return {
    activeHold,
    storedHold,
    holdQuery,
    holdMessage,
    remainingSeconds,
    isCheckingHold: Boolean(storedHold) && holdQuery.isFetching,
    isCreatingHold: createHoldMutation.isPending,
    isReleasingHold: releaseHoldMutation.isPending,
    createHold: createHoldMutation.mutate,
    releaseHold: releaseHoldMutation.mutate,
    clearHoldMessage: () => setHoldMessage(null),
    clearAfterConfirmation,
  }
}
