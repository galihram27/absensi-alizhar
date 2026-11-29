import { useEffect, useState } from 'react'
import { Check, Loader2, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { inisial } from '@/lib/format'
import { cn } from '@/lib/utils'
import { kandidat as ambilKandidat, type Kandidat } from '@/services/akunService'

const JEDA_PENCARIAN_MS = 300

type Props = {
  role: 'GURU' | 'ORANG_TUA'
  terpilih: Kandidat | null
  onPilih: (kandidat: Kandidat) => void
}

/** Daftar guru/orang tua yang belum punya akun, dengan pencarian nama. */
export function PilihKandidat({ role, terpilih, onPilih }: Props) {
  const [teks, setTeks] = useState('')
  const [daftar, setDaftar] = useState<Kandidat[] | null>(null)

  useEffect(() => {
    let masihAktif = true
    setDaftar(null)
    const jeda = window.setTimeout(async () => {
      try {
        const hasil = await ambilKandidat(role, teks.trim())
        if (masihAktif) setDaftar(hasil)
      } catch {
        if (masihAktif) setDaftar([])
      }
    }, JEDA_PENCARIAN_MS)
    return () => {
      masihAktif = false
      window.clearTimeout(jeda)
    }
  }, [role, teks])

  const labelObjek = role === 'GURU' ? 'guru' : 'orang tua'

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder={`Cari nama ${labelObjek}...`}
          aria-label={`Cari nama ${labelObjek}`}
          className="h-11 rounded-lg pl-9"
          autoComplete="off"
        />
      </div>

      <div role="listbox" aria-label={`Pilih ${labelObjek}`} className="max-h-52 overflow-y-auto rounded-xl border border-border p-1">
        {daftar === null && (
          <p className="flex items-center gap-2 px-3 py-4 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Memuat…
          </p>
        )}
        {daftar?.length === 0 && (
          <p className="px-3 py-4 text-sm text-muted-foreground">
            {role === 'GURU'
              ? 'Tidak ada guru tanpa akun yang cocok.'
              : 'Tidak ada orang tua tanpa akun yang cocok. Pastikan orang tua sudah terhubung ke anak di menu Data Orang Tua.'}
          </p>
        )}
        {daftar?.map((k) => {
          const dipilih = k.id === terpilih?.id
          return (
            <button
              key={k.id}
              type="button"
              role="option"
              aria-selected={dipilih}
              onClick={() => onPilih(k)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                dipilih ? 'bg-badge-aktif' : 'hover:bg-muted',
              )}
            >
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                {inisial(k.nama)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{k.nama}</span>
                <span className="block truncate text-xs text-muted-foreground">{k.keterangan}</span>
              </span>
              {dipilih && <Check className="size-4 shrink-0 text-primary" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
