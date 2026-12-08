import { Paperclip } from 'lucide-react'
import { cn } from '@/lib/utils'
import { alamatLampiran, type PengajuanIzin } from '@/services/izinService'

/** Nama lampiran yang bisa diklik (buka di tab baru); "Tanpa lampiran" bila tidak ada. */
export function TautanLampiran({ pengajuan, className }: { pengajuan: PengajuanIzin; className?: string }) {
  if (!pengajuan.lampiran) return <span className={cn('text-xs text-muted-foreground', className)}>Tanpa lampiran</span>
  return (
    <a
      href={alamatLampiran(pengajuan.id)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={cn('inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-primary hover:underline', className)}
      title={pengajuan.lampiran.nama}
    >
      <Paperclip className="size-3.5 shrink-0" />
      <span className="truncate">{pengajuan.lampiran.nama}</span>
    </a>
  )
}
