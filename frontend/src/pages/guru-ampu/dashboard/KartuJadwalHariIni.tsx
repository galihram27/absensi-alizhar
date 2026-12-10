import { Link } from 'react-router'
import { CalendarX2 } from 'lucide-react'
import { Kartu, KepalaKartu } from '@/components/bersama/Kartu'
import { Skeleton } from '@/components/ui/skeleton'
import type { SesiGuru } from '@/services/guruAmpuService'
import { AksiSesi, BadgeStatusSesi } from '../bersama/StatusSesi'

/** Kartu "Jadwal hari ini" di dashboard guru. `sesi` null = masih memuat. */
export function KartuJadwalHariIni({ sesi, hariIni }: { sesi: SesiGuru[] | null; hariIni: string }) {
  return (
    <Kartu tanpaPadding className="h-fit overflow-hidden">
      <KepalaKartu
        judul="Jadwal hari ini"
        kanan={
          <Link to="/guru/jadwal" className="text-xs font-semibold text-primary hover:underline">
            Jadwal mingguan
          </Link>
        }
      />
      {sesi === null && (
        <div className="space-y-3 p-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      )}
      {sesi?.length === 0 && (
        <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-muted-foreground">
          <CalendarX2 className="size-9 opacity-60" />
          Tidak ada jadwal mengajar hari ini.
        </div>
      )}
      {sesi && sesi.length > 0 && (
        <ul className="divide-y divide-border">
          {sesi.map((s) => (
            <BarisSesi key={`${s.idJadwal}-${s.tanggal}`} sesi={s} hariIni={hariIni} />
          ))}
        </ul>
      )}
    </Kartu>
  )
}

function BarisSesi({ sesi, hariIni }: { sesi: SesiGuru; hariIni: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 text-sm">
      <div className="w-24 shrink-0">
        <p className="font-semibold">
          Jam {sesi.jamKeMulai}–{sesi.jamKeSelesai}
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {sesi.jamMulai}–{sesi.jamSelesai}
        </p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          Kelas {sesi.kelas.nama} · {sesi.mapel.nama}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {sesi.ruang.nama} · {sesi.jumlahSiswa} siswa
        </p>
      </div>
      <div className="flex items-center gap-3">
        <BadgeStatusSesi status={sesi.status} />
        <AksiSesi sesi={sesi} hariIni={hariIni} />
      </div>
    </li>
  )
}
