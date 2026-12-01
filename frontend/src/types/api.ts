/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Shared API types for the frontend application.
 */

// =========================================================
// BACKEND CONNECTION
// =========================================================

export type ApiConnectionStatus = 'loading' | 'connected' | 'unavailable'

export interface ApiConnectionResult {
  status: Exclude<ApiConnectionStatus, 'loading'>
  baseUrl: string
  probePath: string
  httpStatus: number | null
  latencyMs: number
  checkedAt: string
  message: string | null
}

// =========================================================
// RESPONSE ENVELOPES
// =========================================================

/**
 * The existing backend returns {"message": "...", "data": ...}.
 * New endpoints keep that shape and add an optional machine-readable "code"
 * on errors (see docs/PRD-AMENDMENTS.md, D-20 / D-21).
 */
export interface ApiEnvelope<TData> {
  message: string
  data: TData
  code?: string
}

export interface ApiErrorEnvelope {
  message?: string
  code?: string
  error?: {
    message?: string
    code?: string
    details?: unknown
  }
}
