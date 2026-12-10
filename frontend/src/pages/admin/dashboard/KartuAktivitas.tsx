import { Link } from 'react-router'
import { KepalaKartu, Kartu } from '@/components/bersama/Kartu'
import { Skeleton } from '@/components/ui/skeleton'
import { formatJamAtauRelatif } from '@/lib/format'
import type { DashboardAdmin, JenisAktivitas } from '@/services/dashboardAdminService'

type Aktivitas = DashboardAdmin['aktivitasTerbaru'][number]

// Nama singkat tiap jenis log aktivitas, tampil kecil di bawah deskripsi.
const JUDUL_AKTIVITAS: Record<JenisAktivitas, string> = {
  SINKRONISASI: 'Sinkronisasi data sekolah',
  BUAT_AKUN: 'Pembuatan akun',
  UBAH_AKUN: 'Perubahan akun',
  RESET_PASSWORD: 'Reset kata sandi',
  HAPUS_AKUN: 'Penghapusan akun',
  PEMETAAN_ORANG_TUA: 'Pemetaan orang tua',
  KELOLA_ORANG_TUA: 'Data orang tua',
  SUBMIT_ABSENSI: 'Presensi pelajaran',
  CATAT_KETERLAMBATAN: 'Keterlambatan',
  AJUKAN_IZIN: 'Pengajuan izin',
  VERIFIKASI_IZIN: 'Verifikasi izin',
  LOGIN: 'Login',
}

/** Kartu "Aktivitas terbaru": tabel di layar lebar, daftar di HP. `daftar` null = masih memuat. */
export function KartuAktivitas({ daftar }: { daftar: Aktivitas[] | null }) {
  return (
    <Kartu tanpaPadding className="overflow-hidden">
      <KepalaKartu
        judul="Aktivitas terbaru"
        kanan={
          <Link to="/admin/laporan?tipe=aktivitas" className="text-xs font-semibold text-primary hover:underline">
            Lihat semua
          </Link>
        }
      />
      <IsiAktivitas daftar={daftar} />
    </Kartu>
  )
}

function IsiAktivitas({ daftar }: { daftar: Aktivitas[] | null }) {
  if (daftar === null) {
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-8" />
        ))}
      </div>
    )
  }

  if (daftar.length === 0) {
    return <p className="px-5 py-10 text-center text-sm text-muted-foreground">Belum ada aktivitas tercatat.</p>
  }

  return (
    <>
      <ul className="divide-y divide-border md:hidden">
        {daftar.map((aktivitas) => (
          <li key={aktivitas.id} className="px-5 py-3">
            <p className="text-sm">{aktivitas.deskripsi}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {aktivitas.pelaku ?? 'Sistem'} · {formatJamAtauRelatif(aktivitas.waktu)}
            </p>
          </li>
        ))}
      </ul>

      <table className="hidden w-full text-sm md:table">
        <thead>
          <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
            <th className="w-36 px-5 py-2.5 font-semibold">Waktu</th>
            <th className="px-5 py-2.5 font-semibold">Aktivitas</th>
            <th className="w-56 px-5 py-2.5 font-semibold">Oleh</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {daftar.map((aktivitas) => (
            <tr key={aktivitas.id}>
              <td className="px-5 py-3 whitespace-nowrap text-muted-foreground">
                <time dateTime={aktivitas.waktu}>{formatJamAtauRelatif(aktivitas.waktu)}</time>
              </td>
              <td className="px-5 py-3">
                <p>{aktivitas.deskripsi}</p>
                <p className="text-xs text-muted-foreground">{JUDUL_AKTIVITAS[aktivitas.jenis]}</p>
              </td>
              <td className="px-5 py-3">{aktivitas.pelaku ?? 'Sistem'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
