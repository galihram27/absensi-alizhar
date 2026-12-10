import { useId } from 'react'
import { Search } from 'lucide-react'
import { Kartu } from '@/components/bersama/Kartu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Kelas } from '@/services/dataSekolahService'
import type { TipeLaporan } from '@/services/laporanService'

export type FilterLayar = {
  tipe: TipeLaporan
  /** "semua", "t-8" (seluruh tingkat 8), atau "k-12" (rombel dengan id 12) */
  kelas: string
  dari: string
  sampai: string
  cari: string
}

export const LABEL_TIPE: Record<TipeLaporan, string> = {
  kehadiran: 'Rekap kehadiran',
  keterlambatan: 'Keterlambatan',
  aktivitas: 'Aktivitas sistem',
  izin: 'Pengajuan izin',
}

const KELAS_ISIAN = 'h-10! w-full rounded-[10px] bg-card'

type Props = {
  draf: FilterLayar
  onUbahDraf: (draf: FilterLayar) => void
  semuaKelas: Kelas[]
  onTampilkan: () => void
}

/** Kartu filter laporan: jenis, rentang tanggal, kelas, lalu tombol "Tampilkan". */
export function KartuFilterLaporan({ draf, onUbahDraf, semuaKelas, onTampilkan }: Props) {
  const id = useId()
  const ubah = (perubahan: Partial<FilterLayar>) => onUbahDraf({ ...draf, ...perubahan })
  // Aktivitas sistem tidak terikat kelas; laporan kehadiran tidak memakai pencarian.
  const pakaiKelas = draf.tipe !== 'aktivitas'
  const pakaiPencarian = draf.tipe !== 'kehadiran'

  return (
    <Kartu className="mb-4 p-5!">
      <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr_auto]">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-tipe`}>Jenis laporan</Label>
          <Select value={draf.tipe} onValueChange={(v) => ubah({ tipe: v as TipeLaporan })}>
            <SelectTrigger id={`${id}-tipe`} className={KELAS_ISIAN}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(LABEL_TIPE) as TipeLaporan[]).map((tipe) => (
                <SelectItem key={tipe} value={tipe}>
                  {LABEL_TIPE[tipe]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${id}-dari`}>Dari</Label>
          <Input
            id={`${id}-dari`}
            type="date"
            value={draf.dari}
            max={draf.sampai}
            onChange={(e) => ubah({ dari: e.target.value })}
            className="h-10 rounded-[10px] bg-card"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${id}-sampai`}>Sampai</Label>
          <Input
            id={`${id}-sampai`}
            type="date"
            value={draf.sampai}
            min={draf.dari}
            onChange={(e) => ubah({ sampai: e.target.value })}
            className="h-10 rounded-[10px] bg-card"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${id}-kelas`}>Kelas</Label>
          <Select value={pakaiKelas ? draf.kelas : 'semua'} onValueChange={(v) => ubah({ kelas: v })} disabled={!pakaiKelas}>
            <SelectTrigger id={`${id}-kelas`} className={KELAS_ISIAN}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value="semua">Semua kelas</SelectItem>
              {[7, 8, 9].map((tingkat) => (
                <SelectGroup key={tingkat}>
                  <SelectLabel className="pt-2 text-[11px] font-semibold">Kelas {tingkat}</SelectLabel>
                  <SelectItem value={`t-${tingkat}`}>Seluruh kelas {tingkat}</SelectItem>
                  {semuaKelas
                    .filter((k) => k.tingkat === tingkat)
                    .map((k) => (
                      <SelectItem key={k.id} value={`k-${k.id}`}>
                        Kelas {k.namaKelas}
                      </SelectItem>
                    ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button className="h-10 rounded-[10px] px-5 sm:col-span-2 lg:col-span-1" onClick={onTampilkan}>
          Tampilkan
        </Button>
      </div>

      {pakaiPencarian && (
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={draf.cari}
            onChange={(e) => ubah({ cari: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && onTampilkan()}
            placeholder={draf.tipe === 'aktivitas' ? 'Cari deskripsi aktivitas' : 'Cari nama atau NIS siswa'}
            aria-label="Pencarian"
            className="h-10 rounded-[10px] bg-card pl-9"
          />
        </div>
      )}
    </Kartu>
  )
}
