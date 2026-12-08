import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { daftarAnak, type Anak } from '@/services/portalOrangTuaService'

// Orang tua dengan > 1 anak memilih anak yang sedang dipantau; pilihan disimpan di localStorage
// agar tetap sama setelah halaman dimuat ulang (PLAN.md Fase 13).
const KUNCI_PENYIMPANAN = 'alizhar.anakTerpilih'

type NilaiAnakTerpilih = {
  daftar: Anak[]
  /** null selama memuat atau bila belum ada anak yang terhubung. */
  anak: Anak | null
  memuat: boolean
  gagal: boolean
  pilihAnak: (id: number) => void
  muatUlang: () => void
}

const AnakTerpilihContext = createContext<NilaiAnakTerpilih | null>(null)

function idTersimpan(): number | null {
  const nilai = Number(window.localStorage.getItem(KUNCI_PENYIMPANAN))
  return Number.isInteger(nilai) && nilai > 0 ? nilai : null
}

export function AnakTerpilihProvider({ children }: { children: ReactNode }) {
  const [daftar, setDaftar] = useState<Anak[]>([])
  const [idTerpilih, setIdTerpilih] = useState<number | null>(idTersimpan)
  const [memuat, setMemuat] = useState(true)
  const [gagal, setGagal] = useState(false)

  const muatUlang = useCallback(() => {
    setMemuat(true)
    setGagal(false)
    daftarAnak()
      .then(setDaftar)
      .catch(() => setGagal(true))
      .finally(() => setMemuat(false))
  }, [])

  useEffect(muatUlang, [muatUlang])

  const pilihAnak = useCallback((id: number) => {
    window.localStorage.setItem(KUNCI_PENYIMPANAN, String(id))
    setIdTerpilih(id)
  }, [])

  // Pilihan tersimpan bisa usang (anak sudah tidak terhubung) → kembali ke anak pertama.
  const anak = daftar.find((a) => a.id === idTerpilih) ?? daftar[0] ?? null

  const nilai = useMemo(() => ({ daftar, anak, memuat, gagal, pilihAnak, muatUlang }), [daftar, anak, memuat, gagal, pilihAnak, muatUlang])
  return <AnakTerpilihContext.Provider value={nilai}>{children}</AnakTerpilihContext.Provider>
}

export function useAnakTerpilih(): NilaiAnakTerpilih {
  const nilai = useContext(AnakTerpilihContext)
  if (!nilai) throw new Error('useAnakTerpilih harus dipakai di dalam <AnakTerpilihProvider>')
  return nilai
}
