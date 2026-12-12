import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Props = {
  judul: string
  subjudul?: ReactNode
  aksi?: ReactNode
  /**
   * Letakkan aksi selalu di bawah sub-judul. Tanpa ini aksi ada di kanan bila muat, dan bisa
   * berpindah ke bawah saat lebar area berubah sedikit (mis. scrollbar muncul/hilang).
   */
  aksiDiBawah?: boolean
  className?: string
}

/** Kepala halaman: judul, sub-judul abu, dan tombol aksi di kanan. */
export function PageHeader({ judul, subjudul, aksi, aksiDiBawah = false, className }: Props) {
  return (
    <div className={cn('mb-5 flex gap-4', aksiDiBawah ? 'flex-col items-start' : 'flex-wrap items-end justify-between', className)}>
      <div className="min-w-0">
        <h1 className="text-[22px] leading-tight font-bold tracking-[-0.025em] text-foreground md:text-[26px]">{judul}</h1>
        {subjudul && <p className="mt-1 text-sm text-muted-foreground">{subjudul}</p>}
      </div>
      {aksi && <div className="flex flex-wrap items-center gap-3">{aksi}</div>}
    </div>
  )
}
