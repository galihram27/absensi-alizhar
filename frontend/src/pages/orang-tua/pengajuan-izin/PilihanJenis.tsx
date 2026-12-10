import { cn } from '@/lib/utils'
import type { JenisIzin } from '@/services/izinService'

const PILIHAN: { jenis: JenisIzin; label: string; labelHp: string }[] = [
  { jenis: 'SAKIT', label: 'Sakit', labelHp: 'Sakit' },
  { jenis: 'IZIN_KELUARGA', label: 'Izin keluarga', labelHp: 'Izin' },
  { jenis: 'DISPENSASI', label: 'Dispensasi', labelHp: 'Dispensasi' },
]

/** Tombol bersegmen "Sakit | Izin keluarga | Dispensasi" (radio). */
export function PilihanJenis({ nilai, onUbah }: { nilai: JenisIzin; onUbah: (jenis: JenisIzin) => void }) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1.5 text-sm font-medium">Jenis</legend>
      <div role="radiogroup" aria-label="Jenis pengajuan" className="grid grid-cols-3 gap-1 rounded-[10px] bg-muted p-1">
        {PILIHAN.map((p) => {
          const terpilih = p.jenis === nilai
          return (
            <button
              key={p.jenis}
              type="button"
              role="radio"
              aria-checked={terpilih}
              onClick={() => onUbah(p.jenis)}
              className={cn(
                'h-8 rounded-lg text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                terpilih ? 'bg-card font-semibold shadow-xs' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span className="sm:hidden">{p.labelHp}</span>
              <span className="hidden sm:inline">{p.label}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
