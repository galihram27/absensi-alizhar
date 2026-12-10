import { ClipboardCheck, CircleCheck, RefreshCw, Users } from 'lucide-react'
import { KartuStatistik } from '@/components/bersama/KartuStatistik'
import { formatJamAtauRelatif, formatPersen } from '@/lib/format'
import type { DashboardAdmin } from '@/services/dashboardAdminService'

const LABEL_SINKRON = { BERJALAN: 'Sedang berjalan', SUKSES: 'Berhasil', GAGAL: 'Gagal' } as const

/**
 * Empat kartu angka di atas dashboard. Semua angka dihitung dari data dashboard yang sudah ada.
 * TODO(desain): desain baru menampilkan "Terlambat hari ini" dan "Izin menunggu"; angka itu belum
 * dikirim endpoint dashboard admin, jadi sementara diganti "Sudah diabsen" dan "Sinkronisasi terakhir".
 */
export function RingkasanStatistik({ data }: { data: DashboardAdmin | null }) {
  const jenjang = data?.kehadiranPerJenjang ?? []
  const jumlahSiswa = jenjang.reduce((total, j) => total + j.jumlahSiswa, 0)
  const jumlahRombel = jenjang.reduce((total, j) => total + j.jumlahKelas, 0)
  const jumlahTercatat = jenjang.reduce((total, j) => total + j.jumlahTercatat, 0)

  // persenHadir tiap tingkat = hadir ÷ tercatat, jadi rata-rata berbobot "tercatat" = persen hadir seluruh sekolah.
  const totalBobot = jenjang.reduce((total, j) => total + (j.persenHadir ?? 0) * j.jumlahTercatat, 0)
  const persenSekolah = jumlahTercatat > 0 ? formatPersen(totalBobot / jumlahTercatat) : '–'

  const sinkron = data?.sinkronisasiTerakhir ?? null
  const memuat = data === null

  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      <KartuStatistik
        label="Siswa aktif"
        nilai={memuat ? null : jumlahSiswa.toLocaleString('id-ID')}
        keterangan={`${jumlahRombel} rombel`}
        ikon={Users}
        warna="biru"
      />
      <KartuStatistik
        label="Kehadiran hari ini"
        nilai={memuat ? null : persenSekolah}
        keterangan={jumlahTercatat > 0 ? 'dari siswa yang sudah diabsen' : 'belum ada presensi'}
        ikon={CircleCheck}
        warna="hijau"
      />
      <KartuStatistik
        label="Sudah diabsen"
        nilai={memuat ? null : jumlahTercatat.toLocaleString('id-ID')}
        keterangan="siswa tercatat hari ini"
        ikon={ClipboardCheck}
        warna="kuning"
      />
      <KartuStatistik
        label="Sinkronisasi terakhir"
        nilai={memuat ? null : sinkron ? LABEL_SINKRON[sinkron.status] : '–'}
        keterangan={sinkron ? formatJamAtauRelatif(sinkron.waktu) : 'belum pernah'}
        ikon={RefreshCw}
        warna={sinkron?.status === 'GAGAL' ? 'merah' : 'hijau'}
      />
    </div>
  )
}
