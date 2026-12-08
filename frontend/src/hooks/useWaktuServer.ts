import { useEffect, useState } from 'react'
import { ambilWaktuServer } from '@/services/umumService'

// Selisih jam server − jam laptop (ms). Diukur sekali per sesi halaman, lalu dipakai semua timer.
let selisihMs: Promise<number> | null = null

async function ukurSelisih(): Promise<number> {
  const sebelum = Date.now()
  const { sekarang } = await ambilWaktuServer()
  const sesudah = Date.now()
  // Anggap jam server dibaca di tengah perjalanan request.
  return Date.parse(sekarang) - (sebelum + sesudah) / 2
}

/**
 * Jam server saat ini, diperbarui tiap detik. Dipakai timer pembinaan agar tidak bergantung
 * pada jam laptop guru yang bisa meleset (PLAN.md Fase 12).
 */
export function useWaktuServer(): Date {
  const [selisih, setSelisih] = useState(0)
  const [sekarang, setSekarang] = useState(() => new Date())

  useEffect(() => {
    selisihMs ??= ukurSelisih().catch(() => {
      selisihMs = null
      return 0
    })
    let aktif = true
    void selisihMs.then((ms) => aktif && setSelisih(ms))
    return () => {
      aktif = false
    }
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => setSekarang(new Date(Date.now() + selisih)), 1000)
    setSekarang(new Date(Date.now() + selisih))
    return () => window.clearInterval(id)
  }, [selisih])

  return sekarang
}
