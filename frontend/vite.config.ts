/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Vite configuration for the frontend application.
 */

import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  // =========================================================
  // DEVELOPMENT SERVER
  // =========================================================

  server: {
    port: 5173,
    // The existing backend allows only localhost:5173 through CORS.
    // Never let Vite silently move to another port.
    strictPort: true,
  },

  preview: {
    port: 4173,
    strictPort: true,
  },

  // =========================================================
  // TESTING
  // =========================================================

  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./vitest.setup.ts'],
    restoreMocks: true,
    css: false,
  },
})
