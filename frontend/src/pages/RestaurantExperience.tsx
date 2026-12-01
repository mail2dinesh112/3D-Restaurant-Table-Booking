/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Live availability, hold and guest booking experience.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { ZodError } from 'zod'

import { CustomerDetailsForm } from '@/components/booking/CustomerDetailsForm'
import { ReservationPreferences } from '@/components/booking/ReservationPreferences'
import { RestaurantCanvas } from '@/components/restaurant3d/RestaurantCanvas'
import { TableLabel } from '@/components/restaurant3d/TableLabel'
import { TableDetailsPanel } from '@/components/table/TableDetailsPanel'
import { TableStatusLegend } from '@/components/table/TableStatusLegend'
import { useBookingHold } from '@/hooks/useBookingHold'
import { useTableAvailability, tableAvailabilityQueryKey } from '@/hooks/useTableAvailability'
import { useTableSelection } from '@/hooks/useTableSelection'
import type { CustomerDetails } from '@/schemas/booking.schema'
import type { AvailabilityResponse } from '@/schemas/reservation.schema'
import type { AvailabilityRequest } from '@/services/reservation-api'
import { loadBookingSession } from '@/services/booking-session.service'
import type { BookingSession } from '@/services/booking-session.service'
import { getAvailability, getHold, confirmBooking } from '@/services/reservation-api'
import { ApiError } from '@/services/api-error'
import { getReservationErrorMessage } from '@/services/reservation-error'
import type { RestaurantTableWithAvailability } from '@/types/table'
import {
  getAvailabilityBootstrapDate,
  getDefaultReservationPreferences,
} from '@/utils/reservation-time'
import type { ReservationPreferences as ReservationPreferencesValue } from '@/utils/reservation-time'

const EMPTY_TABLES: readonly RestaurantTableWithAvailability[] = []
const BOOTSTRAP_START_TIME = '11:00'

function formatCountdown(seconds: number | null): string {
  if (seconds === null) {
    return '—:—'
  }

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

export default function RestaurantExperience() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [bookingSession, setBookingSession] = useState<BookingSession | null>(null)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [sessionWarning, setSessionWarning] = useState<string | null>(null)
  const [preferences, setPreferences] = useState<ReservationPreferencesValue | null>(null)
  const [showCustomerForm, setShowCustomerForm] = useState(false)
  const [focusError, setFocusError] = useState<string | null>(null)
  const tableLabelElements = useRef(new Map<string, HTMLDivElement>())
  const appliedHoldIdRef = useRef<string | null>(null)
  const selectedRestoredHoldIdRef = useRef<string | null>(null)

  useEffect(() => {
    try {
      const session = loadBookingSession()
      setBookingSession(session)
      if (session.warning) {
        setSessionWarning(session.warning)
      }
    } catch (error) {
      if (error instanceof DOMException || error instanceof ZodError || error instanceof Error) {
        setSessionError(
          'This browser could not restore reservation storage. Enable browser session storage and reload to continue.',
        )
        return
      }

      throw error
    }
  }, [])

  const bootstrapDate = useMemo(() => getAvailabilityBootstrapDate(), [])
  const bootstrapQuery = useQuery({
    queryKey: ['reservation-bootstrap', bookingSession?.clientSessionId ?? null, bootstrapDate],
    queryFn: () => {
      const clientSessionId = bookingSession?.clientSessionId
      if (!clientSessionId) {
        throw new Error('A browser booking session is required before loading restaurant hours.')
      }

      return getAvailability({
        reservation_date: bootstrapDate,
        start_time: BOOTSTRAP_START_TIME,
        guest_count: 1,
        client_session_id: clientSessionId,
      })
    },
    enabled: bookingSession !== null && sessionError === null,
    staleTime: Infinity,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  useEffect(() => {
    if (bootstrapQuery.data && !preferences) {
      setPreferences(getDefaultReservationPreferences(bootstrapQuery.data))
    }
  }, [bootstrapQuery.data, preferences])

  const availabilityRequest = useMemo<AvailabilityRequest | null>(() => {
    if (!bookingSession || !preferences || !preferences.startTime) {
      return null
    }

    return {
      reservation_date: preferences.reservationDate,
      start_time: preferences.startTime,
      guest_count: preferences.guestCount,
      client_session_id: bookingSession.clientSessionId,
    }
  }, [bookingSession, preferences])

  const availabilityQuery = useTableAvailability(availabilityRequest)
  const liveTables = availabilityQuery.data?.tables ?? EMPTY_TABLES
  const { selectedTable, selectedTableId, selectTable, clearSelection } =
    useTableSelection(liveTables)
  const bookingHold = useBookingHold(bookingSession?.storedHold ?? null)

  useEffect(() => {
    const activeHold = bookingHold.activeHold
    if (!activeHold || appliedHoldIdRef.current === activeHold.persisted.holdId) {
      return
    }

    appliedHoldIdRef.current = activeHold.persisted.holdId
    setPreferences({
      reservationDate: activeHold.server.reservation_date,
      startTime: activeHold.server.start_time,
      guestCount: activeHold.server.guest_count,
    })
  }, [bookingHold.activeHold])

  useEffect(() => {
    const activeHold = bookingHold.activeHold
    if (
      !activeHold ||
      availabilityQuery.isFetching ||
      selectedRestoredHoldIdRef.current === activeHold.persisted.holdId
    ) {
      return
    }

    if (liveTables.some((table) => table.id === activeHold.persisted.tableId)) {
      selectedRestoredHoldIdRef.current = activeHold.persisted.holdId
      selectTable(activeHold.persisted.tableId)
    }
  }, [availabilityQuery.isFetching, bookingHold.activeHold, liveTables, selectTable])

  const [bookingSubmissionError, setBookingSubmissionError] = useState<string | null>(null)
  const bookingMutation = useMutation({
    mutationFn: async (customerDetails: CustomerDetails) => {
      const hold = bookingHold.activeHold
      if (!hold) {
        throw new Error('An active table hold is required before confirming a booking.')
      }

      const verifiedHold = await getHold(hold.persisted.holdId, hold.persisted.sessionToken)
      if (verifiedHold.expires_in_seconds <= 0) {
        throw new ApiError('The reservation hold has expired.', {
          status: 410,
          code: 'HOLD_EXPIRED',
        })
      }

      return confirmBooking(
        {
          hold_id: hold.persisted.holdId,
          guest_count: verifiedHold.guest_count,
          customer_name: customerDetails.customerName,
          customer_phone: customerDetails.customerPhone,
        },
        hold.persisted.sessionToken,
      )
    },
    onSuccess: (booking, customerDetails) => {
      const holdStorageCleared = bookingHold.clearAfterConfirmation()
      setShowCustomerForm(false)
      navigate(`/confirmation/${booking.booking_reference}`, {
        state: {
          customerName: customerDetails.customerName,
          holdCleanupWarning: holdStorageCleared
            ? undefined
            : 'Your booking is confirmed. Close this tab to clear the saved hold details from this browser.',
        },
      })
    },
    onError: (error) => {
      setBookingSubmissionError(getReservationErrorMessage(error, 'booking'))
      if (error instanceof ApiError && error.code === 'TABLE_UNAVAILABLE') {
        void queryClient.invalidateQueries({ queryKey: tableAvailabilityQueryKey })
      }
      if (
        error instanceof ApiError &&
        ['HOLD_EXPIRED', 'HOLD_INVALID', 'HOLD_FORBIDDEN'].includes(error.code ?? '')
      ) {
        void bookingHold.holdQuery.refetch()
      }
    },
    retry: 0,
  })

  const focusTarget = useMemo(
    () =>
      selectedTable
        ? {
            id: selectedTable.id,
            position: selectedTable.position,
          }
        : null,
    [selectedTable],
  )

  const handleFocusError = useCallback((message: string | null) => {
    setFocusError(message)
  }, [])

  const registerTableLabel = useCallback((tableId: string, element: HTMLDivElement | null) => {
    if (element) {
      tableLabelElements.current.set(tableId, element)
    } else {
      tableLabelElements.current.delete(tableId)
    }
  }, [])

  const handleTableSelect = useCallback(
    (tableId: string) => {
      if (availabilityQuery.isFetching) {
        return
      }

      const table = liveTables.find((candidate) => candidate.id === tableId)
      if (!table || !table.isActive || table.status === 'TOO_SMALL') {
        return
      }

      if (tableId !== selectedTableId) {
        setShowCustomerForm(false)
        setBookingSubmissionError(null)
      }
      selectTable(tableId)
    },
    [availabilityQuery.isFetching, liveTables, selectTable, selectedTableId],
  )

  const handlePreferencesChange = useCallback(
    (nextPreferences: ReservationPreferencesValue) => {
      setPreferences(nextPreferences)
      clearSelection()
      setShowCustomerForm(false)
      setBookingSubmissionError(null)
    },
    [clearSelection],
  )

  const handleCreateHold = useCallback(() => {
    if (!selectedTable || !preferences || !bookingSession) {
      return
    }

    bookingHold.clearHoldMessage()
    bookingHold.createHold({
      table: selectedTable,
      preferences,
      clientSessionId: bookingSession.clientSessionId,
    })
  }, [bookingHold, bookingSession, preferences, selectedTable])

  const handleConfirmBooking = useCallback(
    async (details: CustomerDetails) => {
      setBookingSubmissionError(null)
      try {
        await bookingMutation.mutateAsync(details)
      } catch (error) {
        setBookingSubmissionError(getReservationErrorMessage(error, 'booking'))
      }
    },
    [bookingMutation],
  )

  const handleReleaseHold = useCallback(() => {
    setShowCustomerForm(false)
    bookingHold.releaseHold()
  }, [bookingHold])

  if (sessionError) {
    return (
      <main className="fixed inset-0 grid place-items-center bg-[#211b17] p-6 text-[#f5ecdf]">
        <div
          role="alert"
          className="max-w-md rounded-2xl border border-amber-300/20 bg-[#17130f] p-6"
        >
          <h1 className="font-display text-2xl">Reservation session unavailable</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/65">{sessionError}</p>
          <Link className="mt-5 inline-flex text-sm text-[#e4b475] underline" to="/">
            Return to welcome
          </Link>
        </div>
      </main>
    )
  }

  if (bootstrapQuery.isError) {
    return (
      <main className="fixed inset-0 grid place-items-center bg-[#211b17] p-6 text-[#f5ecdf]">
        <div
          role="alert"
          className="max-w-md rounded-2xl border border-rose-300/20 bg-[#17130f] p-6"
        >
          <h1 className="font-display text-2xl">Live reservations unavailable</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/65">
            {getReservationErrorMessage(bootstrapQuery.error, 'availability')}
          </p>
          <button
            type="button"
            onClick={() => void bootstrapQuery.refetch()}
            className="mt-5 rounded-lg bg-[#d79645] px-4 py-2 text-sm font-semibold text-[#21170d]"
          >
            Retry
          </button>
          <Link className="ml-4 inline-flex text-sm text-[#e4b475] underline" to="/">
            Return to welcome
          </Link>
        </div>
      </main>
    )
  }

  if (availabilityQuery.isError && !availabilityQuery.data) {
    return (
      <main className="fixed inset-0 grid place-items-center bg-[#211b17] p-6 text-[#f5ecdf]">
        <div
          role="alert"
          className="max-w-md rounded-2xl border border-rose-300/20 bg-[#17130f] p-6"
        >
          <h1 className="font-display text-2xl">Live table availability unavailable</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/65">
            {getReservationErrorMessage(availabilityQuery.error, 'availability')}
          </p>
          <button
            type="button"
            onClick={() => void availabilityQuery.refetch()}
            className="mt-5 rounded-lg bg-[#d79645] px-4 py-2 text-sm font-semibold text-[#21170d]"
          >
            Retry
          </button>
          <Link className="ml-4 inline-flex text-sm text-[#e4b475] underline" to="/">
            Return to welcome
          </Link>
        </div>
      </main>
    )
  }

  const bootstrapData = bootstrapQuery.data
  if (!bootstrapData) {
    return (
      <main className="fixed inset-0 grid place-items-center bg-[#211b17] text-[#f5ecdf]">
        <p role="status" className="text-sm text-white/70">
          Checking restaurant reservations…
        </p>
      </main>
    )
  }

  const restaurant: AvailabilityResponse['restaurant'] = bootstrapData.restaurant
  const visibleTables = liveTables.filter((table) => table.isActive && table.status !== 'TOO_SMALL')
  const holdIsActive = bookingHold.storedHold !== null
  const selectedHoldMatches =
    selectedTable !== null && bookingHold.activeHold?.persisted.tableId === selectedTable.id
  const holdQueryError =
    bookingHold.storedHold && bookingHold.holdQuery.isError
      ? 'We could not verify your saved hold. Retry the check before continuing.'
      : null
  const panelError =
    bookingSubmissionError ?? bookingHold.holdMessage ?? holdQueryError ?? sessionWarning ?? null

  if (availabilityRequest && availabilityQuery.isPending && !availabilityQuery.data) {
    return (
      <main className="fixed inset-0 grid place-items-center bg-[#211b17] text-[#f5ecdf]">
        <p role="status" className="text-sm text-white/70">
          Loading live table availability…
        </p>
      </main>
    )
  }

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#211b17] text-[#f5ecdf]">
      {availabilityQuery.data ? (
        <RestaurantCanvas
          tables={liveTables}
          selectedTableId={selectedTableId}
          focusTarget={focusTarget}
          tableLabelElements={tableLabelElements.current}
          onTableSelect={handleTableSelect}
          onFocusError={handleFocusError}
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-[#211b17]">
          <p role="status" className="text-sm text-white/70">
            Choose a reservation time to load live tables.
          </p>
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[11] overflow-hidden"
      >
        {visibleTables.map((table) => (
          <TableLabel
            key={table.id}
            tableId={table.id}
            tableNumber={table.tableNumber}
            capacity={table.capacity}
            status={table.status}
            selected={selectedTableId === table.id}
            onElement={registerTableLabel}
          />
        ))}
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-black/50 via-transparent to-black/45"
      />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4 sm:p-6">
        <Link
          to="/"
          className="pointer-events-auto inline-flex items-center gap-3 rounded-xl border border-white/15 bg-[#17130f]/75 px-3 py-2.5 shadow-lg backdrop-blur-md transition hover:border-[#d5a66f]/55 hover:bg-[#17130f]/90 sm:px-4 sm:py-3"
        >
          <span aria-hidden="true" className="text-lg text-[#e4b475]">
            ←
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold">Leave the room</span>
            <span className="text-[10px] uppercase tracking-[0.16em] text-white/55">
              Back to welcome
            </span>
          </span>
        </Link>

        <div className="hidden rounded-xl border border-white/15 bg-[#17130f]/70 px-4 py-3 text-right shadow-lg backdrop-blur-md sm:block">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#e4b475]">Now exploring</p>
          <p className="mt-1 text-sm font-medium">{restaurant.name}</p>
          <p className="mt-0.5 text-[11px] text-white/55">
            {visibleTables.length} tables · live booking status
          </p>
        </div>

        <Link
          to="/cancel"
          className="pointer-events-auto rounded-xl border border-white/15 bg-[#17130f]/75 px-3 py-2.5 text-xs font-medium text-white/80 shadow-lg backdrop-blur-md transition hover:border-[#d5a66f]/55 hover:text-white sm:px-4 sm:py-3"
        >
          Cancel booking
        </Link>
      </header>

      <div className="pointer-events-none absolute inset-x-4 top-[84px] z-20 flex justify-center sm:top-[92px]">
        <ReservationPreferences
          availability={bootstrapData}
          preferences={
            preferences ?? {
              reservationDate: bootstrapData.reservation_date,
              startTime: bootstrapData.start_time,
              guestCount: bootstrapData.guest_count,
            }
          }
          onChange={handlePreferencesChange}
          holdActive={holdIsActive}
          isRefreshing={availabilityQuery.isFetching}
        />
      </div>

      {sessionWarning ? (
        <p
          role="status"
          className="pointer-events-none absolute left-1/2 top-[172px] z-20 -translate-x-1/2 rounded-lg border border-amber-300/20 bg-[#17130f]/90 px-4 py-2 text-center text-[11px] text-amber-100"
        >
          {sessionWarning}
        </p>
      ) : null}

      <TableStatusLegend />

      <TableDetailsPanel
        table={selectedTable}
        availability={selectedTable?.status ?? null}
        focusError={focusError}
        onClose={() => {
          setShowCustomerForm(false)
          clearSelection()
        }}
      >
        {selectedTable ? (
          <div className="flex flex-col gap-3">
            {panelError ? (
              <p
                role="alert"
                className="rounded-lg border border-amber-300/20 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-100"
              >
                {panelError}
              </p>
            ) : null}

            {bookingHold.storedHold && bookingHold.isCheckingHold ? (
              <p role="status" className="text-xs text-white/65">
                Verifying your saved five-minute hold…
              </p>
            ) : null}

            {selectedHoldMatches && bookingHold.activeHold ? (
              <>
                <div className="rounded-xl border border-sky-300/20 bg-sky-400/10 p-3">
                  <p className="text-xs font-medium text-sky-100">Your table is held</p>
                  <p className="mt-1 text-[11px] text-white/70">
                    Complete your details before the timer ends.
                  </p>
                  <p
                    className="mt-2 font-mono text-lg tabular-nums text-sky-100"
                    aria-label={`${bookingHold.remainingSeconds ?? 0} seconds remaining`}
                  >
                    {formatCountdown(bookingHold.remainingSeconds)}
                  </p>
                </div>

                {showCustomerForm ? (
                  <>
                    <CustomerDetailsForm
                      isSubmitting={bookingMutation.isPending}
                      canSubmit={
                        bookingHold.activeHold !== null &&
                        bookingHold.remainingSeconds !== null &&
                        bookingHold.remainingSeconds > 0 &&
                        !bookingHold.holdQuery.isFetching
                      }
                      errorMessage={bookingSubmissionError}
                      onSubmit={handleConfirmBooking}
                    />
                    <button
                      type="button"
                      disabled={bookingHold.isReleasingHold || bookingMutation.isPending}
                      onClick={handleReleaseHold}
                      className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white/70 transition hover:bg-white/5 disabled:opacity-50"
                    >
                      Release table hold
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={bookingHold.remainingSeconds === 0}
                      onClick={() => setShowCustomerForm(true)}
                      className="rounded-xl bg-[#d79645] px-4 py-3 text-sm font-semibold text-[#21170d] transition hover:bg-[#e6aa5d] disabled:opacity-50"
                    >
                      Continue to guest details
                    </button>
                    <button
                      type="button"
                      disabled={bookingHold.isReleasingHold}
                      onClick={handleReleaseHold}
                      className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white/70 transition hover:bg-white/5 disabled:opacity-50"
                    >
                      Release table hold
                    </button>
                  </>
                )}
              </>
            ) : bookingHold.storedHold ? (
              bookingHold.activeHold ? (
                <div className="flex flex-col gap-3">
                  <p className="text-xs leading-relaxed text-white/70">
                    Your existing hold is for table {bookingHold.activeHold.persisted.tableNumber}.
                    Release it before reserving this table.
                  </p>
                  <button
                    type="button"
                    disabled={bookingHold.isReleasingHold}
                    onClick={handleReleaseHold}
                    className="rounded-xl border border-amber-200/20 bg-amber-300/10 px-4 py-3 text-sm font-medium text-amber-100 transition hover:bg-amber-300/15 disabled:opacity-50"
                  >
                    {bookingHold.isReleasingHold ? 'Releasing hold…' : 'Release current hold'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={bookingHold.holdQuery.isFetching}
                  onClick={() => void bookingHold.holdQuery.refetch()}
                  className="rounded-xl border border-white/15 px-4 py-3 text-sm text-white/80 transition hover:bg-white/5 disabled:opacity-50"
                >
                  Retry hold verification
                </button>
              )
            ) : selectedTable.status === 'AVAILABLE' ||
              (selectedTable.status === 'SELECTED' && !bookingHold.storedHold) ? (
              <button
                type="button"
                disabled={
                  availabilityQuery.isFetching ||
                  bookingHold.isCreatingHold ||
                  !preferences?.startTime
                }
                onClick={handleCreateHold}
                className="rounded-xl bg-[#d79645] px-4 py-3 text-sm font-semibold text-[#21170d] transition hover:bg-[#e6aa5d] disabled:cursor-wait disabled:opacity-55"
              >
                {bookingHold.isCreatingHold
                  ? 'Holding this table…'
                  : selectedTable.status === 'SELECTED'
                    ? 'Start a new 5-minute hold'
                    : 'Hold this table for 5 minutes'}
              </button>
            ) : null}

            {selectedTable.status === 'SELECTED' && !bookingHold.storedHold ? (
              <p className="text-[11px] leading-relaxed text-white/55">
                A hold for this browser session exists, but its secure credentials are unavailable.
                Creating a new hold will replace it.
              </p>
            ) : null}
          </div>
        ) : null}
      </TableDetailsPanel>

      <aside
        aria-label="Movement controls"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-2xl border border-white/15 bg-[#17130f]/80 px-4 py-3 shadow-xl backdrop-blur-md sm:px-5 sm:py-4">
          <span className="flex items-center gap-2 text-xs text-white/75">
            <kbd className="rounded border border-white/20 bg-white/10 px-2 py-1 font-mono text-[10px] text-white">
              W A S D
            </kbd>
            <span>or arrows to walk</span>
          </span>
          <span className="text-xs text-white/75">
            Drag to look around · Click a table to inspect
          </span>
          <span className="hidden text-[10px] uppercase tracking-[0.12em] text-white/45 lg:inline">
            {availabilityQuery.isFetching
              ? 'Updating availability…'
              : 'Desktop restaurant experience'}
          </span>
        </div>
      </aside>

      {availabilityQuery.isError && availabilityQuery.data ? (
        <p
          role="status"
          className="pointer-events-none absolute bottom-28 left-1/2 z-20 -translate-x-1/2 rounded-lg border border-amber-300/20 bg-[#17130f]/90 px-4 py-2 text-xs text-amber-100"
        >
          Live availability could not be refreshed. The displayed table status may be out of date.
        </p>
      ) : null}

      <p className="sr-only" role="status">
        Live restaurant environment loaded. Choose a reservation date, time and party size, then
        click an available table to begin a reservation.
      </p>
    </main>
  )
}
