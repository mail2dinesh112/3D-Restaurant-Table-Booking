/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Reusable Zod schemas shared across features.
 */

import { z } from 'zod'

// =========================================================
// NETWORK ADDRESSES
// =========================================================

/**
 * Accepts only absolute http(s) URLs.
 * A bare host such as "localhost:8000" is rejected so that environment
 * misconfiguration fails loudly instead of producing relative requests.
 */
export const httpUrlSchema = z
  .string()
  .trim()
  .min(1, { message: 'A URL is required' })
  .refine(
    (value) => {
      try {
        const url = new URL(value)
        return url.protocol === 'http:' || url.protocol === 'https:'
      } catch {
        return false
      }
    },
    { message: 'Enter a valid http(s) URL, for example http://localhost:8000' },
  )
