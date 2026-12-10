import { Link } from 'react-router'
import { KepalaKartu, Kartu } from '@/components/bersama/Kartu'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPersen } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { DashboardAdmin, StatusPersen } from '@/services/dashboardAdminService'

type Jenjang = DashboardAdmin['kehadiranPerJenjang'][number]

// Warna bar mengikuti status dari backend: hijau normal, kuning perlu perhatian, merah rendah.
const WARNA_BAR: Record<StatusPersen, string> = {
  OPTIMAL: 'bg-primary',
  PERLU_PERHATIAN: 'bg-status-izin',
  RENDAH: 'bg-status-alfa',
  BELUM_ADA_DATA: 'bg-transparent',
}

/** Kartu "Kehadiran per tingkat": tabel di layar lebar, daftar di HP. `daftar` null = masih memuat. */
export function KartuKehadiranTingkat({ daftar }: { daftar: Jenjang[] | null }) {
  return (
    <Kartu tanpaPadding className="overflow-hidden">
      <KepalaKartu judul="Kehadiran per tingkat" kanan="Diperbarui tiap 60 detik" />
      {daftar === null ? (
        <div className="space-y-3 p-5">
          {[7, 8, 9].map((tingkat) => (
            <Skeleton key={tingkat} className="h-8" />
          ))}
        </div>
      ) : (
        <>
          <DaftarHP daftar={daftar} />
          <TabelLebar daftar={daftar} />
        </>
      )}
    </Kartu>
  )
}

function TeksPersen({ jenjang }: { jenjang: Jenjang }) {
  return <span className="tabular-nums">{jenjang.persenHadir === null ? '–' : formatPersen(jenjang.persenHadir)}</span>
}

function Bar({ jenjang, className }: { jenjang: Jenjang; className?: string }) {
  const persen = jenjang.persenHadir ?? 0
  return (
    <div
      role="progressbar"
      aria-label={`Kehadiran kelas ${jenjang.tingkat}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={persen}
      className={cn('h-2 overflow-hidden rounded-full bg-muted', className)}
    >
      <div className={cn('h-full rounded-full', WARNA_BAR[jenjang.status])} style={{ width: `${persen}%` }} />
    </div>
  )
}

function DaftarHP({ daftar }: { daftar: Jenjang[] }) {
  return (
    <ul className="divide-y divide-border md:hidden">
      {daftar.map((jenjang) => (
        <li key={jenjang.tingkat} className="px-5 py-3.5">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold">Kelas {jenjang.tingkat}</span>
            <TeksPersen jenjang={jenjang} />
          </div>
          <Bar jenjang={jenjang} className="mt-2" />
          <p className="mt-1.5 text-xs text-muted-foreground">
            {jenjang.jumlahKelas} rombel · {jenjang.jumlahSiswa.toLocaleString('id-ID')} siswa
          </p>
        </li>
      ))}
    </ul>
  )
}

function TabelLebar({ daftar }: { daftar: Jenjang[] }) {
  return (
    <table className="hidden w-full text-sm md:table">
      <thead>
        <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
          <th className="px-5 py-2.5 font-semibold">Tingkat</th>
          <th className="px-5 py-2.5 font-semibold">Rombel</th>
          <th className="px-5 py-2.5 font-semibold">Siswa</th>
          <th className="px-5 py-2.5 font-semibold">Kehadiran</th>
          <th className="px-5 py-2.5">
            <span className="sr-only">Aksi</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {daftar.map((jenjang) => (
          <tr key={jenjang.tingkat}>
            <td className="px-5 py-3.5 font-semibold">Kelas {jenjang.tingkat}</td>
            <td className="px-5 py-3.5 tabular-nums">{jenjang.jumlahKelas}</td>
            <td className="px-5 py-3.5 tabular-nums">{jenjang.jumlahSiswa.toLocaleString('id-ID')}</td>
            <td className="px-5 py-3.5">
              <div className="flex items-center gap-3">
                <Bar jenjang={jenjang} className="w-44" />
                <TeksPersen jenjang={jenjang} />
              </div>
            </td>
            <td className="px-5 py-3.5 text-right">
              <Link to="/admin/laporan" className="text-xs font-semibold text-primary hover:underline">
                Lihat
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
