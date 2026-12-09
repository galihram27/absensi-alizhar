import { cn } from '@/lib/utils'
import { LABEL_JENIS_IZIN } from '@/components/bersama/izin/izin'
import type { JenisIzin } from '@/services/izinService'

export const KETERANGAN_JENIS: Record<JenisIzin, { singkat: string; panjang: string }> = {
  SAKIT: { singkat: 'Surat Dokter / Keterangan', panjang: 'Keterangan sakit / pemulihan kesehatan peserta didik' },
  IZIN_KELUARGA: { singkat: 'Kepentingan mendesak', panjang: 'Keperluan keluarga yang penting / mendesak' },
  DISPENSASI: { singkat: 'Lomba / Tugas sekolah', panjang: 'Mewakili sekolah dalam lomba atau kegiatan resmi' },
}

const URUTAN: JenisIzin[] = ['SAKIT', 'IZIN_KELUARGA', 'DISPENSASI']

/** Tiga kartu pilihan Jenis Permohonan (radio). */
export function PilihanJenis({ nilai, onUbah }: { nilai: JenisIzin; onUbah: (jenis: JenisIzin) => void }) {
  return (
    <fieldset>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <legend className="text-sm font-semibold">Jenis Permohonan</legend>
        <span className="text-xs font-medium text-primary">{KETERANGAN_JENIS[nilai].panjang}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 md:gap-3" role="radiogroup" aria-label="Jenis permohonan">
        {URUTAN.map((jenis) => {
          const terpilih = jenis === nilai
          return (
            <button
              key={jenis}
              type="button"
              role="radio"
              aria-checked={terpilih}
              onClick={() => onUbah(jenis)}
              className={cn(
                'relative min-w-0 rounded-xl border px-2.5 py-2.5 text-left md:px-3 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                terpilih ? 'border-2 border-primary bg-badge-aktif/40' : 'bg-muted/50 hover:bg-muted',
              )}
            >
              <span
                className={cn('absolute top-3 right-3 hidden size-2 rounded-full md:block', terpilih ? 'bg-status-hadir' : 'bg-muted-foreground/30')}
                aria-hidden="true"
              />
              <span className="block text-sm font-semibold">{LABEL_JENIS_IZIN[jenis]}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{KETERANGAN_JENIS[jenis].singkat}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
