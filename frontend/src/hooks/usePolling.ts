import { useEffect, useRef } from 'react'

/**
 * Menjalankan `fn` segera, lalu tiap `intervalMs` selama tab terlihat.
 * Pengganti "real-time" (tanpa WebSocket) — lihat PLAN.md Keputusan default #6.
 */
export function usePolling(fn: () => void | Promise<void>, intervalMs: number, aktif = true) {
  const fnRef = useRef(fn)
  useEffect(() => {
    fnRef.current = fn
  }, [fn])

  useEffect(() => {
    if (!aktif) return
    const jalankan = () => {
      if (document.visibilityState === 'visible') void fnRef.current()
    }
    jalankan()
    const id = window.setInterval(jalankan, intervalMs)
    document.addEventListener('visibilitychange', jalankan)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', jalankan)
    }
  }, [intervalMs, aktif])
}
