import { useEffect, useId, useState } from 'react'
import { Loader2, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { inisial, LABEL_JENIS_KELAMIN } from '@/lib/format'
import { cariMurid, type HasilCariMurid } from '@/services/dataSekolahService'

const JEDA_PENCARIAN_MS = 300
const MINIMAL_HURUF = 2

type Props = {
  /** Murid yang sudah dipilih/terhubung, tidak ditampilkan lagi di hasil. */
  kecualiId: number[]
  onPilih: (murid: HasilCariMurid) => void
  disabled?: boolean
}

/** Kotak pencarian murid (nama/NIS) dengan daftar hasil di bawahnya. */
export function PilihMurid({ kecualiId, onPilih, disabled }: Props) {
  const id = useId()
  const [teks, setTeks] = useState('')
  const [hasil, setHasil] = useState<HasilCariMurid[]>([])
  const [mencari, setMencari] = useState(false)

  useEffect(() => {
    const kataKunci = teks.trim()
    if (kataKunci.length < MINIMAL_HURUF) {
      setHasil([])
      return
    }
    let masihAktif = true
    const jeda = window.setTimeout(async () => {
      setMencari(true)
      try {
        const data = await cariMurid(kataKunci)
        if (masihAktif) setHasil(data)
      } catch {
        if (masihAktif) setHasil([])
      } finally {
        if (masihAktif) setMencari(false)
      }
    }, JEDA_PENCARIAN_MS)
    return () => {
      masihAktif = false
      window.clearTimeout(jeda)
    }
  }, [teks])

  function pilih(murid: HasilCariMurid) {
    onPilih(murid)
    setTeks('')
    setHasil([])
  }

  const hasilTampil = hasil.filter((m) => !kecualiId.includes(m.id))
  const kataKunciCukup = teks.trim().length >= MINIMAL_HURUF

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        id={id}
        value={teks}
        onChange={(e) => setTeks(e.target.value)}
        placeholder="Cari nama atau NIS siswa..."
        aria-label="Cari siswa untuk dihubungkan"
        disabled={disabled}
        className="h-11 rounded-lg bg-muted/60 pl-9"
        autoComplete="off"
      />
      {mencari && <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}

      {kataKunciCukup && !mencari && (
        <ul className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-lg">
          {hasilTampil.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">Siswa tidak ditemukan.</li>}
          {hasilTampil.map((murid) => (
            <li key={murid.id}>
              <button
                type="button"
                onClick={() => pilih(murid)}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm hover:bg-muted"
              >
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-badge-aktif text-xs font-semibold text-badge-aktif-foreground">
                  {inisial(murid.nama)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{murid.nama}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    NIS {murid.nis} • {murid.jenisKelamin ? LABEL_JENIS_KELAMIN[murid.jenisKelamin] : '-'} • Wali kelas:{' '}
                    {murid.waliKelas ?? '-'}
                  </span>
                </span>
                <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-xs font-semibold">Kelas {murid.kelas}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
