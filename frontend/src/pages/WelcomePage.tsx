/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Guest-facing entry point for restaurant reservations.
 */

import { Link } from 'react-router-dom'

import { ConnectionSettingsForm } from '@/components/common/ConnectionSettingsForm'
import { ConnectionStatusCard } from '@/components/common/ConnectionStatusCard'
import { env } from '@/config/env'

// =========================================================
// ROADMAP
// =========================================================

const ROADMAP = [
  {
    phase: 1,
    title: 'Foundation',
    detail: 'Routing, API client, environment configuration and quality gates.',
    current: false,
  },
  {
    phase: 2,
    title: '3D environment',
    detail: 'First-person restaurant scene, lighting and collision.',
    current: false,
  },
  {
    phase: 3,
    title: 'Table interaction',
    detail: 'Availability colours, table selection and cinematic focus.',
    current: false,
  },
  {
    phase: 4,
    title: 'Booking backend',
    detail: 'Availability, temporary holds and conflict-safe confirmation.',
    current: false,
  },
  {
    phase: 5,
    title: 'Booking journey',
    detail: 'Preferences, guest details, confirmation and cancellation pages.',
    current: true,
  },
  {
    phase: 6,
    title: 'Hardening',
    detail: 'Concurrency, 3D performance and browser compatibility tests.',
    current: false,
  },
] as const

// =========================================================
// COMPONENT
// =========================================================

export function WelcomePage() {
  return (
    <div className="flex flex-col gap-12">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
        <section className="flex flex-col gap-6">
          <span className="w-fit rounded-full border border-ember-500/30 bg-ember-500/10 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-ember-400">
            Interactive reservations · no account required
          </span>

          <h1 className="font-display text-4xl leading-[1.1] text-sand-50 sm:text-5xl">
            Explore the room.
            <br />
            Choose your table.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-sand-400">
            Explore a modern dining room, check live table availability for your date and party,
            then confirm a five-minute hold with your name and mobile number.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/explore"
              className="rounded-xl bg-ember-500 px-5 py-3 text-sm font-semibold text-ink-950 transition hover:bg-ember-400"
            >
              Find a table
            </Link>

            <Link
              to="/cancel"
              className="rounded-xl border border-ink-600 px-5 py-3 text-sm font-medium text-sand-200 transition hover:bg-ink-800"
            >
              Manage a booking
            </Link>
          </div>

          <dl className="grid max-w-lg grid-cols-2 gap-4 border-t border-ink-800 pt-6 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <dt className="text-[11px] uppercase tracking-[0.14em] text-sand-400">Seating</dt>
              <dd className="text-sm text-sand-100">2 · 4 · 6 guests</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-[11px] uppercase tracking-[0.14em] text-sand-400">Hold window</dt>
              <dd className="text-sm text-sand-100">5 minutes</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-[11px] uppercase tracking-[0.14em] text-sand-400">Layout</dt>
              <dd className="text-sm text-sand-100">JSON driven</dd>
            </div>
          </dl>
        </section>

        <ConnectionStatusCard />
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
        <ConnectionSettingsForm />

        <section
          aria-labelledby="roadmap-heading"
          className="flex flex-col gap-4 rounded-2xl border border-ink-700 bg-ink-900/40 p-6"
        >
          <div className="flex flex-col gap-1">
            <h2 id="roadmap-heading" className="font-display text-xl text-sand-50">
              Delivery roadmap
            </h2>
            <p className="text-sm text-sand-400">
              Availability and reservations use the restaurant's live booking service.
            </p>
          </div>

          <ol className="flex flex-col gap-3">
            {ROADMAP.map((item) => (
              <li
                key={item.phase}
                className="flex gap-4 rounded-xl border border-ink-800 bg-ink-950/40 px-4 py-3"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border font-mono text-xs ${
                    item.current
                      ? 'border-ember-500/50 bg-ember-500/15 text-ember-400'
                      : 'border-ink-700 text-sand-400'
                  }`}
                >
                  {item.phase}
                </span>

                <span className="flex flex-col gap-0.5">
                  <span className="flex items-center gap-2">
                    <span className="text-sm font-medium text-sand-100">{item.title}</span>
                    {item.current ? (
                      <span className="rounded-full bg-ember-500/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-ember-400">
                        Current
                      </span>
                    ) : null}
                  </span>
                  <span className="text-xs leading-relaxed text-sand-400">{item.detail}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <p className="text-xs text-sand-400">
        Build <span className="font-mono text-sand-200">{env.VITE_APP_ENV}</span> · Reservations are
        confirmed by the restaurant server.
      </p>
    </div>
  )
}
