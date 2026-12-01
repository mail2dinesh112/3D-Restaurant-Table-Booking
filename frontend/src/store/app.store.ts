/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Zustand store for client-side UI preferences.
 *
 * Server state never lives here - TanStack Query owns it.
 */

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

interface AppState {
  /** Developer override for the backend origin. null = use VITE_API_BASE_URL. */
  apiBaseUrlOverride: string | null
  setApiBaseUrlOverride: (url: string) => void
  resetApiBaseUrlOverride: () => void
}

// =========================================================
// STORE
// =========================================================

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      apiBaseUrlOverride: null,

      setApiBaseUrlOverride: (url) => set({ apiBaseUrlOverride: url.trim() }),

      resetApiBaseUrlOverride: () => set({ apiBaseUrlOverride: null }),
    }),
    {
      name: 'restaurant-3d-booking-ui',
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
)
