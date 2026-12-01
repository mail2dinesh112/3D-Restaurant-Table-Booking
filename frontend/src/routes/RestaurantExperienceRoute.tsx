/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Lazy route wrapper for the WebGL-heavy restaurant experience.
 */

import { lazy, Suspense } from 'react'

const RestaurantExperience = lazy(() => import('@/pages/RestaurantExperience'))

// =========================================================
// ROUTE VIEW
// =========================================================

export function RestaurantExperienceRoute() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-dvh place-items-center bg-[#211b17] text-sm text-[#e9dccb]">
          Preparing the restaurant…
        </main>
      }
    >
      <RestaurantExperience />
    </Suspense>
  )
}
