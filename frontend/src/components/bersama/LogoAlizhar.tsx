import { GraduationCap } from 'lucide-react'
import { cn } from '@/lib/utils'

// TODO(desain): ganti dengan logo resmi Al-Izhar hasil ekspor Figma (src/assets/).
export function LogoAlizhar({ className, ukuran = 'md' }: { className?: string; ukuran?: 'sm' | 'md' | 'lg' }) {
  const kelasUkuran = { sm: 'size-9', md: 'size-12', lg: 'size-14' }[ukuran]
  const kelasIkon = { sm: 'size-4', md: 'size-5', lg: 'size-6' }[ukuran]
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border-2 border-white/80 text-white',
        kelasUkuran,
        className,
      )}
      aria-hidden="true"
    >
      <GraduationCap className={kelasIkon} />
    </span>
  )
}
