import { inisial, LABEL_JENIS_KELAMIN } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { JenisIzin, MuridPresensi, StatusPresensi } from '@/services/guruAmpuService'
import { PilihanStatus } from './PilihanStatus'

const LABEL_IZIN: Record<JenisIzin, string> = { SAKIT: 'Sakit', IZIN_KELUARGA: 'Izin Keluarga', DISPENSASI: 'Dispensasi' }

/** Baris non-hadir diberi latar tipis sesuai warna statusnya. */
const LATAR_BARIS: Record<StatusPresensi, string> = {
  HADIR: '',
  IZIN: 'bg-status-izin/5',
  SAKIT: 'bg-status-sakit/5',
  ALFA: 'bg-status-alfa/5',
}

type Props = {
  murid: MuridPresensi[]
  status: Map<number, StatusPresensi>
  onUbahStatus: (idMurid: number, status: StatusPresensi) => void
  terkunci: boolean
}

/**
 * Layar lebar: tabel. HP: daftar kartu per siswa, karena tabel yang digeser ke samping menyembunyikan
 * kolom Opsi Presensi dan terlihat seperti hanya punya 3 kolom.
 */
export function TabelPresensi(props: Props) {
  return (
    <>
      <div className="hidden md:block">
        <TabelLayarLebar {...props} />
      </div>
      <DaftarKartuHP {...props} />
    </>
  )
}

function DaftarKartuHP({ murid, status, onUbahStatus, terkunci }: Props) {
  return (
    <ul className="md:hidden">
      {murid.map((m, i) => {
        const statusSiswa = status.get(m.idMurid) ?? null
        return (
          <li key={m.idMurid} className={cn('space-y-3 border-b px-4 py-3 last:border-0', statusSiswa && LATAR_BARIS[statusSiswa])}>
            <div className="flex items-center gap-3">
              <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
              <div className="min-w-0 flex-1">
                <SelNama murid={m} tampilkanNis />
              </div>
            </div>
            <PilihanStatus nilai={statusSiswa} onPilih={(s) => onUbahStatus(m.idMurid, s)} namaSiswa={m.nama} nonaktif={terkunci} />
          </li>
        )
      })}
    </ul>
  )
}

function TabelLayarLebar({ murid, status, onUbahStatus, terkunci }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[46rem] text-sm">
        <thead>
          <tr className="border-b text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <th className="w-16 px-5 py-3">No</th>
            <th className="w-32 px-3 py-3">NIS</th>
            <th className="px-3 py-3">Nama Siswa</th>
            <th className="px-5 py-3">Opsi Presensi</th>
          </tr>
        </thead>
        <tbody>
          {murid.map((m, i) => {
            const statusSiswa = status.get(m.idMurid) ?? null
            return (
              <tr key={m.idMurid} className={cn('border-b last:border-0', statusSiswa && LATAR_BARIS[statusSiswa])}>
                <td className="px-5 py-2.5 font-mono text-muted-foreground">{String(i + 1).padStart(2, '0')}</td>
                <td className="px-3 py-2.5 font-mono text-xs">{m.nis}</td>
                <td className="px-3 py-2.5">
                  <SelNama murid={m} />
                </td>
                <td className="px-5 py-2.5">
                  <PilihanStatus
                    nilai={statusSiswa}
                    onPilih={(s) => onUbahStatus(m.idMurid, s)}
                    namaSiswa={m.nama}
                    nonaktif={terkunci}
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** tampilkanNis: di HP tidak ada kolom NIS, jadi NIS ditulis di bawah nama. */
function SelNama({ murid, tampilkanNis = false }: { murid: MuridPresensi; tampilkanNis?: boolean }) {
  const jenisKelamin = murid.jenisKelamin ? LABEL_JENIS_KELAMIN[murid.jenisKelamin] : null
  return (
    <div className="flex items-center gap-3">
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-badge-aktif text-xs font-semibold text-badge-aktif-foreground">
        {inisial(murid.nama)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium">{murid.nama}</p>
        {tampilkanNis && <p className="font-mono text-xs text-muted-foreground">NIS {murid.nis}</p>}
        <p className="text-xs text-muted-foreground">
          {jenisKelamin}
          {murid.izinDisetujui && (
            <span className="ml-1 font-medium text-status-izin-foreground">
              {jenisKelamin && '• '}Izin disetujui: {LABEL_IZIN[murid.izinDisetujui]}
            </span>
          )}
        </p>
      </div>
    </div>
  )
}
