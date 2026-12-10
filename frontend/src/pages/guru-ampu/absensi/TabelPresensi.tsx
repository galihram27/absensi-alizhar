import { LABEL_JENIS_KELAMIN } from '@/lib/format'
import type { JenisIzin, MuridPresensi, StatusPresensi } from '@/services/guruAmpuService'
import { PilihanStatus } from './PilihanStatus'

const LABEL_IZIN: Record<JenisIzin, string> = { SAKIT: 'Sakit', IZIN_KELUARGA: 'Izin keluarga', DISPENSASI: 'Dispensasi' }

type Props = {
  murid: MuridPresensi[]
  status: Map<number, StatusPresensi>
  onUbahStatus: (idMurid: number, status: StatusPresensi) => void
  terkunci: boolean
}

/** Layar lebar: tabel. HP: daftar per siswa dengan empat tombol selebar baris. */
export function TabelPresensi(props: Props) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <TabelLayarLebar {...props} />
      </div>
      <DaftarHP {...props} />
    </>
  )
}

function DaftarHP({ murid, status, onUbahStatus, terkunci }: Props) {
  return (
    <ul className="divide-y divide-border md:hidden">
      {murid.map((m) => (
        <li key={m.idMurid} className="space-y-2.5 px-4 py-3.5">
          <div>
            <p className="font-semibold">{m.nama}</p>
            <p className="text-xs text-muted-foreground">
              <span className="font-mono">{m.nis}</span>
              <KeteranganIzin murid={m} />
            </p>
          </div>
          <PilihanStatus nilai={status.get(m.idMurid) ?? null} onPilih={(s) => onUbahStatus(m.idMurid, s)} namaSiswa={m.nama} nonaktif={terkunci} />
        </li>
      ))}
    </ul>
  )
}

function TabelLayarLebar({ murid, status, onUbahStatus, terkunci }: Props) {
  return (
    <table className="w-full min-w-[46rem] text-sm">
      <thead>
        <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
          <th className="w-16 px-5 py-2.5 font-semibold">No</th>
          <th className="w-36 px-4 py-2.5 font-semibold">NIS</th>
          <th className="px-4 py-2.5 font-semibold">Nama siswa</th>
          <th className="px-5 py-2.5 font-semibold">Kehadiran</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {murid.map((m, i) => (
          <tr key={m.idMurid}>
            <td className="px-5 py-3 text-muted-foreground tabular-nums">{i + 1}</td>
            <td className="px-4 py-3 font-mono text-xs">{m.nis}</td>
            <td className="px-4 py-3">
              <p className="font-semibold">{m.nama}</p>
              <p className="text-xs text-muted-foreground">
                {m.jenisKelamin ? LABEL_JENIS_KELAMIN[m.jenisKelamin] : ''}
                <KeteranganIzin murid={m} />
              </p>
            </td>
            <td className="px-5 py-3">
              <PilihanStatus nilai={status.get(m.idMurid) ?? null} onPilih={(s) => onUbahStatus(m.idMurid, s)} namaSiswa={m.nama} nonaktif={terkunci} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** " · Izin disetujui (Sakit)" bila siswa punya izin yang sudah disetujui untuk hari ini. */
function KeteranganIzin({ murid }: { murid: MuridPresensi }) {
  if (!murid.izinDisetujui) return null
  return <span className="font-medium text-status-izin-foreground"> · Izin disetujui ({LABEL_IZIN[murid.izinDisetujui]})</span>
}
