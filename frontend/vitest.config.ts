import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Konfigurasi test otomatis frontend (unit, komponen, integrasi).
// Test E2E memakai Playwright dan ada di folder e2e/, jadi tidak ikut di sini.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // Komponen shadcn/ui adalah kode pihak ketiga yang disalin, bukan buatan proyek.
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/components/ui/**', 'src/main.tsx'],
    },
  },
})
