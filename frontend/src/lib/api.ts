import axios from 'axios'

/**
 * Satu-satunya instance axios. Halaman tidak memanggil ini langsung —
 * gunakan fungsi di `src/services/`.
 * baseURL relatif: di dev, Vite mem-proxy `/api` ke http://localhost:4000.
 */
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

/** Ambil pesan error dari respons API (`{ message }`) atau pesan cadangan. */
export function getErrorMessage(error: unknown, fallback = 'Terjadi kesalahan. Coba lagi.'): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.response?.data?.message) return error.response.data.message
    if (!error.response) return 'Tidak dapat terhubung ke server.'
  }
  return fallback
}
