import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

type PropsKerangka = {
  terbuka: boolean
  onTutup: () => void
  judul: string
  deskripsi: string
  /** Ikon/avatar di kiri judul. */
  ikon?: ReactNode
  /** Isi tambahan di bawah judul (mis. info status akun). */
  infoKepala?: ReactNode
  footer: ReactNode
  children: ReactNode
  className?: string
}

/**
 * Dialog form yang rapi untuk isian panjang:
 * kepala & footer tetap di tempat, hanya bagian isi yang bisa di-scroll.
 */
export function DialogKerangka({ terbuka, onTutup, judul, deskripsi, ikon, infoKepala, footer, children, className }: PropsKerangka) {
  return (
    <Dialog open={terbuka} onOpenChange={(buka) => !buka && onTutup()}>
      <DialogContent className={cn('flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl', className)}>
        <div className="flex items-start gap-4 border-b border-border px-6 pt-6 pb-5">
          {ikon}
          <div className="min-w-0 flex-1 pr-6">
            <DialogTitle className="text-lg font-semibold">{judul}</DialogTitle>
            <DialogDescription className="mt-0.5">{deskripsi}</DialogDescription>
            {infoKepala && <div className="mt-2.5">{infoKepala}</div>}
          </div>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">{children}</div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/40 px-6 py-4">{footer}</div>
      </DialogContent>
    </Dialog>
  )
}

/** Satu bagian bernomor di dalam form, mis. "① Data Diri". */
export function BagianForm({ nomor, judul, deskripsi, children }: { nomor: number; judul: string; deskripsi?: string; children: ReactNode }) {
  return (
    <section>
      <div className="mb-4 flex items-start gap-3">
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-badge-aktif text-sm font-semibold text-badge-aktif-foreground">
          {nomor}
        </span>
        <div>
          <h3 className="font-semibold">{judul}</h3>
          {deskripsi && <p className="text-xs text-muted-foreground">{deskripsi}</p>}
        </div>
      </div>
      <div className="pl-10">{children}</div>
    </section>
  )
}
