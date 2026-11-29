import type { LucideIcon } from 'lucide-react'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type OpsiFilter = {
  value: string
  label: string
  keterangan?: string
  ikon: LucideIcon
  /** Kelas warna kotak ikon, mis. "bg-badge-guru text-badge-guru-foreground". */
  warnaIkon?: string
  /** Angka kecil di kanan (mis. jumlah akun per role). */
  jumlah?: number
}

type Props = {
  value: string
  onChange: (value: string) => void
  /** Judul kecil di dalam dropdown & label aksesibilitas, mis. "Filter role". */
  judul: string
  opsi: OpsiFilter[]
  /** Nilai yang berarti "tidak menyaring" (mis. "semua"); selain itu tombol diberi warna aktif. */
  nilaiSemua: string
  className?: string
}

const WARNA_IKON_BAWAAN = 'bg-muted text-foreground'

/** Dropdown filter yang lebih informatif: ikon, keterangan, dan jumlah per opsi. */
export function SelectFilter({ value, onChange, judul, opsi, nilaiSemua, className }: Props) {
  const terpilih = opsi.find((o) => o.value === value) ?? opsi[0]
  const sedangMenyaring = value !== nilaiSemua
  const IkonTerpilih = terpilih?.ikon

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={judul}
        className={cn(
          'h-11 min-w-44 gap-2 rounded-xl border-0 px-4 font-medium transition-colors',
          sedangMenyaring ? 'bg-badge-aktif text-badge-aktif-foreground' : 'bg-muted',
          className,
        )}
      >
        {/* Isi tombol dibuat sendiri agar keterangan & jumlah tidak ikut tampil. */}
        <SelectValue>
          <span className="flex items-center gap-2">
            {IkonTerpilih && <IkonTerpilih className="size-4" />}
            {terpilih?.label}
          </span>
        </SelectValue>
      </SelectTrigger>

      <SelectContent position="popper" align="end" sideOffset={6} className="w-72 rounded-xl p-1.5">
        {/* Radix mewajibkan SelectLabel berada di dalam SelectGroup. */}
        <SelectGroup className="p-0">
        <SelectLabel className="px-2.5 pt-1.5 pb-2 text-[11px] font-semibold tracking-wide uppercase">{judul}</SelectLabel>
        {opsi.map((o) => {
          const Ikon = o.ikon
          return (
            <SelectItem key={o.value} value={o.value} className="gap-3 rounded-lg py-2 pr-9 pl-2 focus:bg-muted">
              <span className={cn('inline-flex size-9 shrink-0 items-center justify-center rounded-lg', o.warnaIkon ?? WARNA_IKON_BAWAAN)}>
                <Ikon className="size-4" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col items-start">
                <span className="font-medium">{o.label}</span>
                {o.keterangan && <span className="text-xs text-muted-foreground">{o.keterangan}</span>}
              </span>
              {o.jumlah !== undefined && (
                <span className="rounded-full bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums ring-1 ring-border">
                  {o.jumlah.toLocaleString('id-ID')}
                </span>
              )}
            </SelectItem>
          )
        })}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
