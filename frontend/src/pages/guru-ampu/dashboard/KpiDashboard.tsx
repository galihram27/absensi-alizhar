import { BellRing, BookOpen, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { DashboardGuru } from '@/services/guruAmpuService'
import { KartuKpi } from '../bersama/KartuKpi'

/** Tiga kartu KPI di atas dashboard guru. `data` null = masih memuat. */
export function KpiDashboard({ data }: { data: DashboardGuru | null }) {
  return (
    <div className="mb-6 grid gap-5 md:grid-cols-3">
      <KartuKpi judul="Jadwal Mengajar Hari Ini" ikon={BookOpen} aksen="border-accent-green" warnaIkon="bg-badge-aktif text-badge-aktif-foreground" siap={data !== null}>
        {data && <IsiJadwalHariIni ringkasan={data.ringkasanHariIni} />}
      </KartuKpi>

      <KartuKpi judul="Kelas yang Diampu" ikon={Users} aksen="border-accent-purple" warnaIkon="bg-muted text-foreground" siap={data !== null}>
        {data && <IsiKelasDiampu kelas={data.kelasDiampu} />}
      </KartuKpi>

      <KartuKpi judul="Absensi Belum Diisi" ikon={BellRing} aksen="border-accent-red" warnaIkon="bg-badge-bahaya text-badge-bahaya-foreground" siap={data !== null}>
        {data && <IsiBelumDiisi daftar={data.absensiBelumDiisi} />}
      </KartuKpi>
    </div>
  )
}

function IsiJadwalHariIni({ ringkasan }: { ringkasan: DashboardGuru['ringkasanHariIni'] }) {
  const bagian = [`${ringkasan.selesai} Selesai`, `${ringkasan.menunggu} Mendatang`]
  if (ringkasan.belumDiabsen > 0) bagian.push(`${ringkasan.belumDiabsen} Belum Diabsen`)

  return (
    <>
      <p className="text-4xl font-semibold">{ringkasan.total} Sesi</p>
      <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
        {bagian.join(' • ')}
      </p>
    </>
  )
}

function IsiKelasDiampu({ kelas }: { kelas: DashboardGuru['kelasDiampu'] }) {
  const daftarNama = kelas.daftar.map((k) => k.nama).join(', ')
  return (
    <>
      <p className="text-4xl font-semibold">{kelas.jumlahRombel} Rombel</p>
      <p className="mt-2 text-xs text-muted-foreground">
        {daftarNama} • <strong className="text-foreground">{kelas.jumlahSiswa.toLocaleString('id-ID')} Siswa</strong>
      </p>
    </>
  )
}

function IsiBelumDiisi({ daftar }: { daftar: DashboardGuru['absensiBelumDiisi'] }) {
  const adaYangBelum = daftar.length > 0
  const rincian = daftar.map((s) => `Kelas ${s.namaKelas} (Sesi ${s.sesiKe})`).join(', ')

  return (
    <>
      <p className={cn('text-4xl font-semibold', adaYangBelum && 'text-destructive')}>{daftar.length} Sesi</p>
      <p className="mt-2 text-xs text-muted-foreground">
        {adaYangBelum ? (
          <>
            Perlu pengisian untuk <strong className="text-foreground">{rincian}</strong>
          </>
        ) : (
          'Semua sesi yang sudah dimulai telah diabsen.'
        )}
      </p>
    </>
  )
}
