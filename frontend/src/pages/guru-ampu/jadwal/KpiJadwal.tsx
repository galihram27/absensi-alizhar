import { Clock, Contact, PieChart, UsersRound } from 'lucide-react'
import { formatPersen } from '@/lib/format'
import type { JadwalGuru } from '@/services/guruAmpuService'
import { KartuKpi } from '../bersama/KartuKpi'

/** KPI "Agenda Hari Ini" & "Siswa Terjadwal". `data` null = masih memuat. */
export function KpiJadwal({ data }: { data: JadwalGuru | null }) {
  return (
    <div className="mb-6 grid gap-5 md:grid-cols-2">
      <KartuKpi judul="AGENDA HARI INI" ikon={Clock} aksen="border-accent-purple" warnaIkon="bg-muted text-primary" siap={data !== null}>
        {data && (
          <>
            <p>
              <span className="text-4xl font-semibold">{data.agendaHariIni.total}</span>{' '}
              <span className="text-sm text-muted-foreground">Sesi Pembelajaran</span>
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <PieChart className="size-3.5" />
              {data.agendaHariIni.selesai} Selesai • {data.agendaHariIni.total - data.agendaHariIni.selesai} Menunggu
            </p>
          </>
        )}
      </KartuKpi>

      <KartuKpi
        judul="SISWA TERJADWAL"
        ikon={Contact}
        aksen="border-accent-yellow"
        warnaIkon="bg-badge-peringatan text-badge-peringatan-foreground"
        siap={data !== null}
      >
        {data && <IsiSiswaTerjadwal siswa={data.siswaTerjadwal} />}
      </KartuKpi>
    </div>
  )
}

function IsiSiswaTerjadwal({ siswa }: { siswa: JadwalGuru['siswaTerjadwal'] }) {
  return (
    <>
      <p>
        <span className="text-4xl font-semibold">{siswa.jumlahSiswa.toLocaleString('id-ID')}</span>{' '}
        <span className="text-sm text-muted-foreground">Siswa ({siswa.jumlahRombel} Rombel)</span>
      </p>
      {/* Rata-rata kehadiran = persen hadir semua sesi guru pada pekan berjalan. */}
      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-primary">
        <UsersRound className="size-3.5" />
        {siswa.rataRataKehadiran === null ? 'Belum ada presensi pekan ini' : `${formatPersen(siswa.rataRataKehadiran)} Rata-rata Kehadiran`}
      </p>
    </>
  )
}
