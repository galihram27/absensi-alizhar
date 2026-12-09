import { useId } from 'react'
import { CalendarDays, CircleCheck, FileSpreadsheet, FileText, Loader2, Search, SlidersHorizontal, Table2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Kelas } from '@/services/dataSekolahService'
import type { FormatEkspor, TipeLaporan } from '@/services/laporanService'

export type FilterLayar = {
  tipe: TipeLaporan
  /** "semua", "t-8" (seluruh tingkat 8), atau "k-12" (rombel dengan id 12) */
  kelas: string
  dari: string
  sampai: string
  cari: string
}

export const LABEL_TIPE: Record<TipeLaporan, string> = {
  kehadiran: 'Rekap Kehadiran Bulanan',
  keterlambatan: 'Keterlambatan',
  aktivitas: 'Aktivitas Sistem',
  izin: 'Pengajuan Izin',
}

const KELAS_GAYA_ISIAN = 'h-11 w-full rounded-xl border-0 bg-muted px-4'

type Props = {
  draf: FilterLayar
  onUbahDraf: (draf: FilterLayar) => void
  semuaKelas: Kelas[]
  mengunduh: FormatEkspor | null
  onTampilkan: () => void
  onUnduh: (format: FormatEkspor) => void
}

/** Kartu "Filter & Parameter Laporan". */
export function KartuFilterLaporan({ draf, onUbahDraf, semuaKelas, mengunduh, onTampilkan, onUnduh }: Props) {
  const id = useId()
  const ubah = (perubahan: Partial<FilterLayar>) => onUbahDraf({ ...draf, ...perubahan })
  // Aktivitas sistem tidak terikat kelas; laporan kehadiran tidak memakai pencarian (sesuai mockup).
  const pakaiKelas = draf.tipe !== 'aktivitas'
  const pakaiPencarian = draf.tipe !== 'kehadiran'

  return (
    <section className="mb-6 rounded-xl bg-card p-5 shadow-sm md:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 items-center justify-center rounded-lg bg-badge-aktif text-primary">
            <SlidersHorizontal className="size-5" />
          </span>
          <h2 className="text-lg font-semibold">Filter &amp; Parameter Laporan</h2>
        </div>
        <p className="text-xs text-muted-foreground">Pilih periode dan kelas untuk pratinjau data</p>
      </div>

      {/* 768px: dua kolom (rentang tanggal selebar dua kolom) agar dua input tanggal tidak keluar kartu. */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-tipe`}>Tipe Laporan</Label>
          <Select value={draf.tipe} onValueChange={(v) => ubah({ tipe: v as TipeLaporan })}>
            <SelectTrigger id={`${id}-tipe`} className={KELAS_GAYA_ISIAN}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={6} className="rounded-xl">
              {(Object.keys(LABEL_TIPE) as TipeLaporan[]).map((tipe) => (
                <SelectItem key={tipe} value={tipe} className="py-2">
                  {LABEL_TIPE[tipe]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${id}-kelas`}>Pilih Kelas</Label>
          <Select value={pakaiKelas ? draf.kelas : 'semua'} onValueChange={(v) => ubah({ kelas: v })} disabled={!pakaiKelas}>
            <SelectTrigger id={`${id}-kelas`} className={KELAS_GAYA_ISIAN}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={6} className="max-h-80 rounded-xl">
              <SelectItem value="semua" className="py-2">
                Semua Kelas 7–9
              </SelectItem>
              {[7, 8, 9].map((tingkat) => (
                <SelectGroup key={tingkat}>
                  <SelectLabel className="pt-2 text-[11px] font-semibold uppercase">Kelas {tingkat}</SelectLabel>
                  <SelectItem value={`t-${tingkat}`} className="py-2">
                    Seluruh Kelas {tingkat}
                  </SelectItem>
                  {semuaKelas
                    .filter((k) => k.tingkat === tingkat)
                    .map((k) => (
                      <SelectItem key={k.id} value={`k-${k.id}`} className="py-2">
                        Kelas {k.namaKelas}
                      </SelectItem>
                    ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>

        <fieldset className="min-w-0 space-y-1.5 md:col-span-2 xl:col-span-1">
          <legend className="mb-1.5 text-sm leading-none font-medium">Rentang Tanggal</legend>
          {/* TODO(desain): mockup memakai satu kolom "01 Nov 2026 – 16 Nov 2026"; di sini dua input tanggal bawaan browser. */}
          <div className="flex h-11 items-center gap-2 rounded-xl bg-muted px-3">
            <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="date"
              value={draf.dari}
              max={draf.sampai}
              onChange={(e) => ubah({ dari: e.target.value })}
              aria-label="Tanggal mulai"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            <span className="text-muted-foreground">–</span>
            <input
              type="date"
              value={draf.sampai}
              min={draf.dari}
              onChange={(e) => ubah({ sampai: e.target.value })}
              aria-label="Tanggal selesai"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
        </fieldset>
      </div>

      {pakaiPencarian && (
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={draf.cari}
            onChange={(e) => ubah({ cari: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && onTampilkan()}
            placeholder={draf.tipe === 'aktivitas' ? 'Cari deskripsi aktivitas...' : 'Cari nama atau NIS siswa...'}
            aria-label="Pencarian"
            className="h-11 rounded-xl border-0 bg-muted pl-11"
          />
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <CircleCheck className="size-4 text-primary" />
          Data tersinkronisasi otomatis dengan presensi real-time
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" className="h-11 rounded-xl px-5" onClick={() => onUnduh('pdf')} disabled={mengunduh !== null}>
            {mengunduh === 'pdf' ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4 text-destructive" />}
            Unduh PDF
          </Button>
          <Button variant="secondary" className="h-11 rounded-xl px-5" onClick={() => onUnduh('xlsx')} disabled={mengunduh !== null}>
            {mengunduh === 'xlsx' ? <Loader2 className="size-4 animate-spin" /> : <FileSpreadsheet className="size-4 text-primary" />}
            Export Excel
          </Button>
          <Button className="h-11 rounded-xl px-5" onClick={onTampilkan}>
            <Table2 className="size-4" />
            Tampilkan Laporan
          </Button>
        </div>
      </div>
    </section>
  )
}
