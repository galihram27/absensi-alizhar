import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'
import { Bell, BellOff } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { usePolling } from '@/hooks/usePolling'
import { formatWaktuRelatif } from '@/lib/format'
import { cn } from '@/lib/utils'
import * as notifikasiService from '@/services/notifikasiService'
import type { Notifikasi } from '@/services/notifikasiService'

const INTERVAL_MS = 60_000

// TODO(desain): tampilan dropdown notifikasi belum ada di mockup; mengikuti gaya kartu "Notifikasi & Aktivitas Terbaru".
export function NotifikasiBell({ className, terang = false }: { className?: string; terang?: boolean }) {
  const navigate = useNavigate()
  const [daftar, setDaftar] = useState<Notifikasi[]>([])
  const [belumDibaca, setBelumDibaca] = useState(0)

  const muat = useCallback(async () => {
    try {
      const hasil = await notifikasiService.daftar(10)
      setDaftar(hasil.data)
      setBelumDibaca(hasil.jumlahBelumDibaca)
    } catch {
      // Diam saja: lonceng bukan bagian penting; dicoba lagi di polling berikutnya.
    }
  }, [])
  usePolling(muat, INTERVAL_MS)

  async function buka(n: Notifikasi) {
    if (!n.sudahDibaca) {
      setDaftar((d) => d.map((x) => (x.id === n.id ? { ...x, sudahDibaca: true } : x)))
      setBelumDibaca((j) => Math.max(0, j - 1))
      void notifikasiService.tandaiDibaca(n.id).catch(() => void muat())
    }
    if (n.tautan) navigate(n.tautan)
  }

  async function bacaSemua() {
    setDaftar((d) => d.map((x) => ({ ...x, sudahDibaca: true })))
    setBelumDibaca(0)
    await notifikasiService.tandaiSemuaDibaca().catch(() => void muat())
  }

  const label = belumDibaca > 0 ? `Notifikasi, ${belumDibaca} belum dibaca` : 'Notifikasi'

  return (
    <DropdownMenu onOpenChange={(buka) => buka && void muat()}>
      <DropdownMenuTrigger
        aria-label={label}
        className={cn(
          'relative inline-flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring',
          terang ? 'text-white hover:bg-white/15' : 'border border-border bg-card text-foreground hover:bg-muted',
          className,
        )}
      >
        <Bell className="size-5" />
        {belumDibaca > 0 && (
          <span className="absolute top-2 right-2.5 size-2 rounded-full bg-status-alfa ring-2 ring-card" aria-hidden="true" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem] max-w-[calc(100vw-1.5rem)] p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <DropdownMenuLabel className="p-0 text-sm font-semibold">Notifikasi</DropdownMenuLabel>
          {belumDibaca > 0 && (
            <button type="button" onClick={() => void bacaSemua()} className="text-xs font-medium text-primary hover:underline">
              Tandai semua dibaca
            </button>
          )}
        </div>
        <DropdownMenuSeparator className="m-0" />
        {daftar.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-muted-foreground">
            <BellOff className="size-6" />
            Belum ada notifikasi.
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto p-1">
            {daftar.map((n) => (
              <DropdownMenuItem
                key={n.id}
                onSelect={() => void buka(n)}
                className={cn('flex items-start gap-3 rounded-lg px-3 py-2.5', !n.sudahDibaca && 'bg-badge-aktif/50')}
              >
                <span
                  className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.sudahDibaca ? 'bg-status-menunggu' : 'bg-primary')}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-snug">{n.judul}</span>
                  <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.pesan}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">{formatWaktuRelatif(n.waktu)}</span>
                </span>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
