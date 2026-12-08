import { CalendarDays, ChevronDown } from 'lucide-react'
import { formatTanggalBerhari, tanggalHariIni } from '@/lib/tanggal'
import { cn } from '@/lib/utils'

/**
 * Tombol tanggal bergaya mockup ("Senin, 16 Nov 2026 (Hari Ini)") yang membuka pemilih tanggal bawaan browser.
 * Input asli dibuat transparan di atas tombol agar tetap bisa dipakai keyboard & pembaca layar.
 */
export function PemilihTanggal({ tanggal, onUbah, className }: { tanggal: string; onUbah: (tanggal: string) => void; className?: string }) {
  const hariIni = tanggalHariIni()
  const label = tanggal === hariIni ? `${formatTanggalBerhari(tanggal)} (Hari Ini)` : formatTanggalBerhari(tanggal)

  return (
    <label className={cn('relative inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium shadow-sm', className)}>
      <CalendarDays className="size-4 text-primary" />
      <span className="whitespace-nowrap">{label}</span>
      <ChevronDown className="size-4 text-muted-foreground" />
      <input
        type="date"
        value={tanggal}
        max={hariIni}
        aria-label="Pilih tanggal presensi"
        onChange={(e) => e.target.value && onUbah(e.target.value)}
        onClick={(e) => e.currentTarget.showPicker?.()}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </label>
  )
}
