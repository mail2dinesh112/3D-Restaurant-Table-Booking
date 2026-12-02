/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Route table and browser router instance.
 */

import { createBrowserRouter, type RouteObject } from 'react-router-dom'

import { AppShell } from '@/components/layout/AppShell'
import { BookingConfirmationPage } from '@/pages/BookingConfirmationPage'
import { CancelBookingPage } from '@/pages/CancelBookingPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { WelcomePage } from '@/pages/WelcomePage'
import { RestaurantExperienceRoute } from '@/routes/RestaurantExperienceRoute'

// =========================================================
// ROUTES
// =========================================================

export const appRoutes: RouteObject[] = [
  {
    path: '/explore',
    element: <RestaurantExperienceRoute />,
  },
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <WelcomePage />,
      },
      {
        path: 'cancel',
        element: <CancelBookingPage />,
      },
      {
        path: 'confirmation/:reference',
        element: <BookingConfirmationPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]

// =========================================================
// ROUTER
// =========================================================

// Vite's BASE_URL is '/' in local development and
// '/3D-Restaurant-Table-Booking/' in the GitHub Pages production build.
// The basename keeps route definitions unchanged while matching the sub-path.
export const router = createBrowserRouter(appRoutes, {
  basename: import.meta.env.BASE_URL,
})
