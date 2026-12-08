import { useEffect } from 'react'

/**
 * Menjalankan `fn` segera, lalu tiap `intervalMs` selama tab terlihat.
 * Pengganti "real-time" (tanpa WebSocket) — lihat PLAN.md Keputusan default #6.
 *
 * `fn` wajib dibungkus useCallback: bila fungsinya berganti (mis. anak atau tanggal yang dipilih berubah),
 * data langsung dimuat ulang dan hitungan interval dimulai lagi.
 */
export function usePolling(fn: () => void | Promise<void>, intervalMs: number, aktif = true) {
  useEffect(() => {
    if (!aktif) return
    const jalankan = () => {
      if (document.visibilityState === 'visible') void fn()
    }
    jalankan()
    const id = window.setInterval(jalankan, intervalMs)
    document.addEventListener('visibilitychange', jalankan)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', jalankan)
    }
  }, [fn, intervalMs, aktif])
}
