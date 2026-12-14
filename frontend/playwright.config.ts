import { defineConfig } from '@playwright/test'

// Test end-to-end: membuka aplikasi lengkap di browser sungguhan.
// Syarat sebelum menjalankan `npm run test:e2e`:
//   1. database berisi seed (npm run db:reset di backend),
//   2. backend (port 4000) dan frontend (port 5173) sudah berjalan dengan `npm run dev`.
export default defineConfig({
  testDir: './e2e',
  // Test berjalan berurutan agar tidak saling mengganggu data yang sama.
  workers: 1,
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:5173',
    // Memakai Google Chrome yang sudah terpasang, jadi tidak perlu mengunduh browser Playwright.
    channel: 'chrome',
    headless: true,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    viewport: { width: 1440, height: 900 },
  },
})
