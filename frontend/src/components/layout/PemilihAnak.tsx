import { ChevronDown } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { cn } from '@/lib/utils'

/**
 * Pilihan anak bergaya tombol bersegmen ("Raka Pratama 8B | Salsa Aulia 7C") di kepala halaman Orang Tua.
 * Hanya tampil bila orang tua punya lebih dari satu anak.
 */
export function PemilihAnak({ className }: { className?: string }) {
  const { daftar, anak, pilihAnak } = useAnakTerpilih()
  if (daftar.length < 2 || !anak) return null

  return (
    <div role="radiogroup" aria-label="Pilih anak yang dipantau" className={cn('inline-flex max-w-full overflow-x-auto rounded-[10px] bg-muted p-1', className)}>
      {daftar.map((a) => {
        const aktif = a.id === anak.id
        return (
          <button
            key={a.id}
            type="button"
            role="radio"
            aria-checked={aktif}
            onClick={() => pilihAnak(a.id)}
            className={cn(
              'h-8 shrink-0 rounded-lg px-3 text-[13px] whitespace-nowrap transition-colors',
              aktif ? 'bg-card font-semibold shadow-xs' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {a.nama} <span className="font-normal text-muted-foreground">{a.kelas}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Versi ringkas untuk HP: tautan "Ganti anak ▾" yang membuka daftar anak. */
export function GantiAnak({ className }: { className?: string }) {
  const { daftar, anak, pilihAnak } = useAnakTerpilih()
  if (daftar.length < 2 || !anak) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn('inline-flex items-center gap-1 text-sm font-semibold text-primary', className)}>
        Ganti anak <ChevronDown className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={String(anak.id)} onValueChange={(v) => pilihAnak(Number(v))}>
          {daftar.map((a) => (
            <DropdownMenuRadioItem key={a.id} value={String(a.id)}>
              {a.nama} <span className="text-muted-foreground">{a.kelas}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
