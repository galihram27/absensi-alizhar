import { cn } from '@/lib/utils'
import type { JenisIzin, MuridPresensi, StatusPresensi } from '@/services/guruAmpuService'
import { PilihanStatus } from './PilihanStatus'

const LABEL_IZIN: Record<JenisIzin, string> = { SAKIT: 'Sakit', IZIN_KELUARGA: 'Izin keluarga', DISPENSASI: 'Dispensasi' }

type Props = {
  murid: MuridPresensi[]
  status: Map<number, StatusPresensi>
  onUbahStatus: (idMurid: number, status: StatusPresensi) => void
  terkunci: boolean
}

/**
 * Daftar siswa satu sesi. Layar lebar: nama di kiri, pilihan status di kanan.
 * HP: pilihan status selebar baris di bawah nama.
 */
export function TabelPresensi({ murid, status, onUbahStatus, terkunci }: Props) {
  return (
    <ol>
      {murid.map((m, i) => {
        const statusSiswa = status.get(m.idMurid) ?? null
        // Latar tipis untuk siswa yang tidak hadir agar mudah dicek ulang sebelum disimpan.
        const tidakHadir = statusSiswa !== null && statusSiswa !== 'HADIR'
        return (
          <li
            key={m.idMurid}
            className={cn(
              'flex flex-col gap-2.5 border-b border-border px-5 py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-4 sm:py-2.5',
              tidakHadir && 'bg-status-izin/5',
            )}
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="w-5 shrink-0 text-right text-[13px] text-muted-foreground tabular-nums">{i + 1}</span>
              <p className="min-w-0 truncate text-sm font-semibold">{m.nama}</p>
              <CatatanIzin murid={m} />
            </div>
            <PilihanStatus
              nilai={statusSiswa}
              onPilih={(s) => onUbahStatus(m.idMurid, s)}
              namaSiswa={m.nama}
              nonaktif={terkunci}
              className="w-full sm:w-64 sm:shrink-0"
            />
          </li>
        )
      })}
    </ol>
  )
}

/** Pil kecil "Izin disetujui (Sakit)" bila siswa punya izin yang sudah disetujui untuk hari ini. */
function CatatanIzin({ murid }: { murid: MuridPresensi }) {
  if (!murid.izinDisetujui) return null
  return (
    <span className="shrink-0 rounded-full bg-status-izin/10 px-2 py-0.5 text-[11.5px] font-medium text-status-izin-foreground">
      Izin disetujui ({LABEL_IZIN[murid.izinDisetujui]})
    </span>
  )
}
