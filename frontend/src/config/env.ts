/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Centralised, validated environment configuration.
 *
 * This is the ONLY module allowed to read import.meta.env.
 */

import { z } from 'zod'

import { httpUrlSchema } from '@/schemas/common.schema'

// =========================================================
// SCHEMA
// =========================================================

const envSchema = z.object({
  VITE_APP_NAME: z.string().trim().min(1).default('Urban Dining'),

  VITE_APP_ENV: z.enum(['development', 'production', 'test']).default('development'),

  VITE_API_BASE_URL: httpUrlSchema.default('http://localhost:8000'),

  VITE_API_PREFIX: z.string().trim().startsWith('/').default('/'),

  VITE_API_HEALTH_PATH: z.string().trim().startsWith('/').default('/health'),

  VITE_API_TIMEOUT_MS: z.coerce.number().int().positive().max(60_000).default(5_000),
})

export type AppEnvironment = z.infer<typeof envSchema>

// =========================================================
// LOADER
// =========================================================

function loadEnvironment(): AppEnvironment {
  const parsed = envSchema.safeParse(import.meta.env)

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'environment'}: ${issue.message}`)
      .join('\n')

    throw new Error(
      [
        'Invalid frontend environment configuration:',
        issues,
        'Check frontend/.env against frontend/.env.example.',
      ].join('\n'),
    )
  }

  return parsed.data
}

export const env: AppEnvironment = loadEnvironment()

// =========================================================
// DERIVED CONFIGURATION
// =========================================================

const stripTrailingSlashes = (value: string): string => value.replace(/\/+$/, '')

export const apiConfig = {
  baseUrl: stripTrailingSlashes(env.VITE_API_BASE_URL),
  prefix: stripTrailingSlashes(env.VITE_API_PREFIX) || '/',
  healthPath: env.VITE_API_HEALTH_PATH,
  timeoutMs: env.VITE_API_TIMEOUT_MS,
} as const

/**
 * Resolves the effective API origin, honouring a developer override.
 */
export function resolveApiBaseUrl(override?: string | null): string {
  const candidate = override?.trim()

  return stripTrailingSlashes(candidate && candidate.length > 0 ? candidate : apiConfig.baseUrl)
}

/**
 * Builds an API path using the configured prefix.
 */
export function buildApiPath(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  return apiConfig.prefix === '/' ? normalizedPath : `${apiConfig.prefix}${normalizedPath}`
}
