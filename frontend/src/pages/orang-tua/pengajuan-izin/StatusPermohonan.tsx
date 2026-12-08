import { FileText } from 'lucide-react'
import { BadgeStatusIzin } from '@/components/bersama/izin/BadgeStatusIzin'
import { LABEL_JENIS_IZIN, periodeIzin } from '@/components/bersama/izin/izin'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { PengajuanIzin } from '@/services/izinService'

type Props = {
  /** null = masih memuat. */
  daftar: PengajuanIzin[] | null
  onPilih: (pengajuan: PengajuanIzin) => void
}

/** Ringkasan satu baris untuk pengajuan terbaru, mis. "Sakit (17 Nov 2026): Menunggu konfirmasi Wali Kelas 8B (…)". */
function ringkasanTerbaru(p: PengajuanIzin): string {
  const wali = p.waliKelas ? ` (${p.waliKelas})` : ''
  if (p.status === 'MENUNGGU') return `Menunggu konfirmasi Wali Kelas ${p.murid.kelas}${wali}.`
  if (p.status === 'DISETUJUI') return `Disetujui${p.verifikasi?.oleh ? ` oleh ${p.verifikasi.oleh}` : ''}.`
  return `Ditolak${p.verifikasi?.catatan ? `: ${p.verifikasi.catatan}` : '.'}`
}

export function StatusPermohonan({ daftar, onPilih }: Props) {
  const terbaru = daftar?.[0]
  return (
    <section className="flex flex-col rounded-xl bg-card p-5 shadow-sm md:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Status Permohonan Terakhir</h2>
          <p className="text-xs text-muted-foreground">Klik permohonan untuk melihat rincian catatan verifikasi</p>
        </div>
        {daftar && (
          <span className="shrink-0 rounded-md border px-2 py-1 text-xs font-medium whitespace-nowrap">{daftar.length} Pengajuan</span>
        )}
      </div>

      {daftar === null && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      )}

      {daftar?.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
          <FileText className="size-10 opacity-60" />
          Belum ada permohonan izin untuk ananda.
        </div>
      )}

      {daftar && daftar.length > 0 && (
        // TODO(desain): mockup menampilkan 3 item tanpa paginasi; di sini semua pengajuan ditampilkan dalam area bergulir.
        <ul className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
          {daftar.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onPilih(p)}
                className={cn(
                  'w-full rounded-xl border px-4 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  i === 0 && p.status === 'MENUNGGU' ? 'border-primary/40 bg-badge-aktif/30' : 'bg-muted/30',
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{LABEL_JENIS_IZIN[p.jenis]}</span>
                  <BadgeStatusIzin status={p.status} />
                </span>
                <span className="mt-1.5 flex items-center justify-between gap-3 text-xs">
                  <span className="shrink-0 font-medium">{periodeIzin(p)}</span>
                  <span className="truncate text-muted-foreground">{p.lampiran?.nama ?? 'Tanpa lampiran'}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {terbaru && (
        <p className="mt-4 truncate border-t pt-3 text-xs" title={ringkasanTerbaru(terbaru)}>
          <span className="font-semibold">
            {LABEL_JENIS_IZIN[terbaru.jenis]} ({periodeIzin(terbaru)}):
          </span>{' '}
          <span className="text-muted-foreground">{ringkasanTerbaru(terbaru)}</span>
        </p>
      )}
    </section>
  )
}
