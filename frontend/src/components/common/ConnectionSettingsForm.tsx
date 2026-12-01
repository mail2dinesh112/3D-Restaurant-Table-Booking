/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Development form that repoints the backend origin.
 *
 * Demonstrates the React Hook Form + Zod + Zustand + TanStack Query wiring
 * that the booking forms will reuse from Phase 5.
 */

import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'

import { resolveApiBaseUrl } from '@/config/env'
import { apiConnectionQueryRoot } from '@/hooks/useApiConnection'
import {
  connectionSettingsSchema,
  type ConnectionSettingsValues,
} from '@/schemas/connection-settings.schema'
import { useAppStore } from '@/store/app.store'

// =========================================================
// COMPONENT
// =========================================================

export function ConnectionSettingsForm() {
  const queryClient = useQueryClient()

  const apiBaseUrlOverride = useAppStore((state) => state.apiBaseUrlOverride)
  const setApiBaseUrlOverride = useAppStore((state) => state.setApiBaseUrlOverride)
  const resetApiBaseUrlOverride = useAppStore((state) => state.resetApiBaseUrlOverride)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<ConnectionSettingsValues>({
    resolver: zodResolver(connectionSettingsSchema),
    defaultValues: {
      apiBaseUrl: resolveApiBaseUrl(apiBaseUrlOverride),
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    setApiBaseUrlOverride(values.apiBaseUrl)

    await queryClient.invalidateQueries({ queryKey: apiConnectionQueryRoot })
  })

  const onReset = () => {
    resetApiBaseUrlOverride()
    reset({ apiBaseUrl: resolveApiBaseUrl(null) })

    void queryClient.invalidateQueries({ queryKey: apiConnectionQueryRoot })
  }

  return (
    <section
      aria-labelledby="settings-heading"
      className="flex flex-col gap-4 rounded-2xl border border-ink-700 bg-ink-900/70 p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="settings-heading" className="font-display text-xl text-sand-50">
          Connection settings
        </h2>
        <p className="text-sm text-sand-400">
          Point this build at another backend origin without editing files.
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex flex-1 flex-col gap-2">
          <label htmlFor="api-base-url" className="text-sm font-medium text-sand-200">
            Backend origin
          </label>

          <input
            id="api-base-url"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="http://localhost:8000"
            aria-invalid={Boolean(errors.apiBaseUrl)}
            aria-describedby={errors.apiBaseUrl ? 'api-base-url-error' : 'api-base-url-hint'}
            className="w-full rounded-lg border border-ink-600 bg-ink-950 px-3 py-2 font-mono text-sm text-sand-100 placeholder:text-ink-600 focus:border-ember-500 focus:outline-none"
            {...register('apiBaseUrl')}
          />

          {errors.apiBaseUrl ? (
            <p id="api-base-url-error" role="alert" className="text-sm text-rust-400">
              {errors.apiBaseUrl.message}
            </p>
          ) : (
            <p id="api-base-url-hint" className="text-xs text-sand-400">
              Stored in this browser only. The backend CORS allow-list must include the frontend
              origin.
            </p>
          )}
        </div>

        <div className="flex gap-2 sm:pt-7">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-ember-500 px-4 py-2 text-sm font-semibold text-ink-950 transition hover:bg-ember-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Applying…' : 'Apply'}
          </button>

          <button
            type="button"
            onClick={onReset}
            disabled={apiBaseUrlOverride === null}
            className="rounded-lg border border-ink-600 px-4 py-2 text-sm font-medium text-sand-200 transition hover:border-sand-400/60 hover:text-sand-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Reset
          </button>
        </div>
      </form>

      {isSubmitSuccessful ? (
        <p role="status" className="text-xs text-moss-400">
          Backend origin applied.
        </p>
      ) : null}
    </section>
  )
}
