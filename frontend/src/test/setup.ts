// Menambah pencocok seperti toBeInTheDocument() dan toBeDisabled() ke expect.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Bersihkan halaman tiruan setelah setiap test agar test berikutnya mulai dari kosong.
afterEach(() => {
  cleanup()
})

// jsdom (browser tiruan) tidak punya ResizeObserver, padahal komponen Radix (checkbox, dialog) memakainya.
// Pengganti kosong ini cukup karena test tidak mengukur ukuran elemen.
class ResizeObserverTiruan {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverTiruan
