import { useId } from 'react'
import { Filter, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export const SEMUA_KELAS = 'semua'

export type FilterLayar = { dari: string; sampai: string; idKelas: string }

type Props = {
  draf: FilterLayar
  onUbahDraf: (draf: FilterLayar) => void
  opsiKelas: { id: number; nama: string }[]
  /** Teks kecil di kanan atas, mis. "Periode Aktif: T.A. 2026/2027 • Semester Ganjil". */
  keteranganPeriode?: string
  onReset: () => void
  onTerapkan: () => void
}

const KELAS_ISIAN = 'h-11 w-full rounded-xl border bg-card px-4 text-sm'

/** Kartu "Parameter Penelusuran Riwayat": dari/sampai tanggal + kelas. Berlaku setelah "Terapkan Filter". */
export function KartuFilterRiwayat({ draf, onUbahDraf, opsiKelas, keteranganPeriode, onReset, onTerapkan }: Props) {
  const id = useId()
  const ubah = (perubahan: Partial<FilterLayar>) => onUbahDraf({ ...draf, ...perubahan })

  return (
    <section className="mb-6 rounded-xl bg-card p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold text-primary">
          <SlidersHorizontal className="size-4" />
          Parameter Penelusuran Riwayat
        </h2>
        {keteranganPeriode && <p className="text-xs text-muted-foreground">Periode Aktif: {keteranganPeriode}</p>}
      </div>

      {/* 768px: tombol turun ke baris sendiri; satu baris penuh baru di layar lebar. */}
      <div className="grid items-end gap-4 md:grid-cols-3 xl:grid-cols-[1fr_1fr_1fr_auto]">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-dari`}>Dari Tanggal</Label>
          <input id={`${id}-dari`} type="date" value={draf.dari} max={draf.sampai} onChange={(e) => ubah({ dari: e.target.value })} className={KELAS_ISIAN} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-sampai`}>Sampai Tanggal</Label>
          <input id={`${id}-sampai`} type="date" value={draf.sampai} min={draf.dari} onChange={(e) => ubah({ sampai: e.target.value })} className={KELAS_ISIAN} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-kelas`}>Kelas</Label>
          <Select value={draf.idKelas} onValueChange={(v) => ubah({ idKelas: v })}>
            <SelectTrigger id={`${id}-kelas`} className={`${KELAS_ISIAN} data-[size=default]:h-11`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={6} className="max-h-80 rounded-xl">
              <SelectItem value={SEMUA_KELAS}>Semua Kelas</SelectItem>
              {opsiKelas.map((k) => (
                <SelectItem key={k.id} value={String(k.id)}>
                  Kelas {k.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2 md:col-span-3 md:justify-end xl:col-span-1">
          <Button variant="secondary" className="h-11 px-4" onClick={onReset}>
            Reset
          </Button>
          <Button className="h-11 px-5" onClick={onTerapkan} disabled={!draf.dari || !draf.sampai}>
            <Filter className="size-4" />
            Terapkan Filter
          </Button>
        </div>
      </div>
    </section>
  )
}
