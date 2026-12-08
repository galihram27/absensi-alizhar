import { Users } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { cn } from '@/lib/utils'

/**
 * Pemilih anak untuk orang tua dengan lebih dari satu anak.
 * TODO(desain): posisi pemilih anak tidak ada di mockup (PLAN.md Pertanyaan Terbuka #19).
 */
export function PemilihAnak({ terang = false, className }: { terang?: boolean; className?: string }) {
  const { daftar, anak, pilihAnak } = useAnakTerpilih()
  if (daftar.length < 2 || !anak) return null

  return (
    <Select value={String(anak.id)} onValueChange={(v) => pilihAnak(Number(v))}>
      <SelectTrigger
        aria-label="Pilih anak yang dipantau"
        className={cn(
          'h-10 min-w-44 gap-2 rounded-lg font-medium data-[size=default]:h-10',
          terang ? 'border-white/30 bg-white/10 text-white [&_svg]:text-white' : 'bg-card',
          className,
        )}
      >
        <Users className="size-4" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" sideOffset={6} className="rounded-xl">
        {daftar.map((a) => (
          <SelectItem key={a.id} value={String(a.id)}>
            {a.nama} ({a.kelas})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
