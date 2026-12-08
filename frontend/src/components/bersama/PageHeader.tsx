import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { ChipTanggal } from './ChipTanggal'

type Props = {
  /** Label kecil hijau di atas judul, mis. "MANAJEMEN AKSES" */
  eyebrow?: string
  /** Teks abu setelah "•", mis. nama sekolah atau tanggal */
  konteks?: string
  eyebrowChip?: boolean
  judul: string
  subjudul?: ReactNode
  tampilkanTanggal?: boolean
  aksi?: ReactNode
  /**
   * Letakkan aksi selalu di bawah sub-judul. Tanpa ini aksi ada di kanan bila muat, dan bisa
   * berpindah ke bawah saat lebar area berubah sedikit (mis. scrollbar muncul/hilang).
   */
  aksiDiBawah?: boolean
  className?: string
}

export function PageHeader({ eyebrow, konteks, eyebrowChip, judul, subjudul, tampilkanTanggal, aksi, aksiDiBawah = false, className }: Props) {
  return (
    <div
      className={cn(
        'mb-6 flex gap-4',
        aksiDiBawah ? 'flex-col items-start' : 'flex-wrap items-end justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
            <span
              className={cn(
                'font-semibold tracking-wide text-primary uppercase',
                eyebrowChip && 'rounded bg-badge-aktif px-2 py-0.5',
              )}
            >
              {eyebrow}
            </span>
            {konteks && (
              <>
                <span className="text-muted-foreground" aria-hidden="true">
                  •
                </span>
                <span className="text-muted-foreground">{konteks}</span>
              </>
            )}
          </p>
        )}
        <h1 className="text-2xl font-semibold text-foreground md:text-3xl">{judul}</h1>
        {subjudul && <p className="mt-1 text-sm text-muted-foreground md:text-base">{subjudul}</p>}
      </div>
      {(tampilkanTanggal || aksi) && (
        <div className="flex flex-wrap items-center gap-3">
          {tampilkanTanggal && <ChipTanggal />}
          {aksi}
        </div>
      )}
    </div>
  )
}
