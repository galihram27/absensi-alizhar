import { FileText } from 'lucide-react'
import { BadgeStatusIzin } from '@/components/bersama/izin/BadgeStatusIzin'
import { formatDiajukan, LABEL_JENIS_IZIN, periodeIzin } from '@/components/bersama/izin/izin'
import { Kartu, KepalaKartu } from '@/components/bersama/Kartu'
import { Skeleton } from '@/components/ui/skeleton'
import type { PengajuanIzin } from '@/services/izinService'

type Props = {
  /** null = masih memuat. */
  daftar: PengajuanIzin[] | null
  onPilih: (pengajuan: PengajuanIzin) => void
}

/** Kartu "Riwayat pengajuan": klik baris untuk melihat rincian & catatan wali kelas. */
export function RiwayatPengajuan({ daftar, onPilih }: Props) {
  return (
    <Kartu tanpaPadding className="overflow-hidden">
      <KepalaKartu judul="Riwayat pengajuan" kanan={daftar && <span className="text-xs text-muted-foreground">{daftar.length} pengajuan</span>} />

      {daftar === null && (
        <div className="space-y-3 p-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      )}

      {daftar?.length === 0 && (
        <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-muted-foreground">
          <FileText className="size-10 opacity-60" />
          Belum ada pengajuan izin untuk anak ini.
        </div>
      )}

      {daftar && daftar.length > 0 && (
        <>
          <ul className="divide-y divide-border md:hidden">
            {daftar.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onPilih(p)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/50">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {LABEL_JENIS_IZIN[p.jenis]} · {periodeIzin(p)}
                    </span>
                    <span className="block text-xs text-muted-foreground">Diajukan {formatDiajukan(p.diajukanPada)}</span>
                  </span>
                  <BadgeStatusIzin status={p.status} />
                </button>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2.5 font-semibold">Tanggal izin</th>
                  <th className="px-4 py-2.5 font-semibold">Jenis</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5 font-semibold">Diajukan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {daftar.map((p) => (
                  <tr key={p.id} onClick={() => onPilih(p)} className="cursor-pointer hover:bg-muted/50">
                    <td className="px-5 py-3 whitespace-nowrap">
                      {/* Tombol agar baris bisa dibuka dengan keyboard; klik di mana pun pada baris juga membuka rincian. */}
                      <button type="button" className="text-left hover:underline" onClick={(e) => (e.stopPropagation(), onPilih(p))}>
                        {periodeIzin(p)}
                      </button>
                    </td>
                    <td className="px-4 py-3">{LABEL_JENIS_IZIN[p.jenis]}</td>
                    <td className="px-4 py-3">
                      <BadgeStatusIzin status={p.status} />
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-muted-foreground">{formatDiajukan(p.diajukanPada)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Kartu>
  )
}
