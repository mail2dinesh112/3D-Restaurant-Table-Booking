/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Normalised error type shared by every API call.
 */

export interface ApiErrorOptions {
  status?: number | null
  code?: string | null
  details?: unknown
}

/**
 * Every rejected request is converted into an ApiError so that UI code never
 * has to inspect Axios-specific error shapes.
 */
export class ApiError extends Error {
  readonly status: number | null

  readonly code: string | null

  readonly details: unknown

  constructor(message: string, options: ApiErrorOptions = {}) {
    super(message)

    this.name = 'ApiError'
    this.status = options.status ?? null
    this.code = options.code ?? null
    this.details = options.details ?? null
  }
}
