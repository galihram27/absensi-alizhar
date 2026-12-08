import { cn } from '@/lib/utils'
import type { SesiPresensi } from '@/services/portalOrangTuaService'
import { BadgeKehadiran } from './BadgeKehadiran'
import { keteranganInput, labelJamKe } from './sesi'

/** Satu jam pelajaran dalam bentuk kartu (Dashboard & daftar mobile Kehadiran). */
export function ItemSesi({ sesi, terpilih = false, onPilih }: { sesi: SesiPresensi; terpilih?: boolean; onPilih?: () => void }) {
  const isi = (
    <>
      <div className="flex w-24 shrink-0 flex-col items-center justify-center rounded-lg border bg-card px-2 py-2 text-center sm:w-28">
        <span className="text-xs font-semibold text-primary sm:text-sm">{labelJamKe(sesi)}</span>
        <span className="text-[11px] text-muted-foreground tabular-nums sm:text-xs">
          {sesi.mulai} – {sesi.selesai}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{sesi.mapel}</p>
        <p className="truncate text-xs text-muted-foreground">{sesi.guru}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">
        <BadgeKehadiran status={sesi.status} />
        <span className="hidden text-xs text-muted-foreground sm:block">{keteranganInput(sesi)}</span>
      </div>
    </>
  )

  const kelas = cn(
    'flex w-full items-center gap-3 rounded-xl border bg-muted/60 p-3 text-left sm:gap-4',
    terpilih && 'border-primary/40 bg-badge-aktif/50',
  )

  if (!onPilih) return <div className={kelas}>{isi}</div>
  return (
    <button type="button" onClick={onPilih} aria-pressed={terpilih} className={cn(kelas, 'hover:bg-muted')}>
      {isi}
    </button>
  )
}
